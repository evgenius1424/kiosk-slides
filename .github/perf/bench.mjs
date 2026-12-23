import { chromium, firefox, webkit, devices } from '@playwright/test'

const target = process.env.BROWSER || 'chromium'
const engines = { chromium, firefox, webkit, chrome: chromium, msedge: chromium }
const engine = engines[target]
if (!engine) throw new Error('Unknown browser: ' + target)
const channel = ['chrome', 'msedge'].includes(target) ? target : undefined
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:3000'
const samples = Number(process.env.SAMPLES || 20)
if (!Number.isInteger(samples) || samples < 1) throw new Error('Invalid SAMPLES')

function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b)
  return Math.round(sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)] * 10) / 10
}

function summarize(values) {
  return {
    samples: values.length,
    p50: percentile(values, 0.5),
    p95: percentile(values, 0.95),
    max: percentile(values, 1),
  }
}

function title(i) {
  return 'Benchmark slide ' + String(i).padStart(3, '0')
}

function fixture(count) {
  return Array.from(
    { length: count },
    (_, i) => '# ' + title(i + 1) + '\n\n- One idea\n- A second point\n- A third point\n',
  ).join('\n---\n\n')
}

async function measure(page, action, selector, expected, event = 'click', value = false) {
  await page.evaluate(
    ({ selector, expected, event, value }) => {
      window.__kioskBenchmark = new Promise((resolve, reject) => {
        let frame = 0
        const timeout = setTimeout(() => {
          document.removeEventListener(event, start, true)
          cancelAnimationFrame(frame)
          reject(new Error('No visible response: ' + selector + ' ' + expected))
        }, 5000)
        function start() {
          const began = performance.now()
          function poll() {
            const node = document.querySelector(selector)
            const actual = value ? node?.value : node?.getAttribute('aria-label')
            const visible = node?.getClientRects().length
            const matches = expected === null || actual?.includes(expected)
            if (visible && matches) {
              frame = requestAnimationFrame(() => {
                clearTimeout(timeout)
                resolve(performance.now() - began)
              })
            } else {
              frame = requestAnimationFrame(poll)
            }
          }
          frame = requestAnimationFrame(poll)
        }
        document.addEventListener(event, start, { capture: true, once: true })
      })
      // Attach a handler immediately; the driver reads the original promise after the action.
      window.__kioskBenchmark.catch(() => {})
    },
    { selector, expected, event, value },
  )
  await action()
  return page.evaluate(() => window.__kioskBenchmark)
}

async function run(browser, profile, count) {
  const context = await browser.newContext(profile.options)
  try {
    const source = fixture(count)
    await context.addInitScript(
      ({ source }) => {
        if (!sessionStorage.getItem('benchmark-seeded')) {
          sessionStorage.setItem('benchmark-seeded', '1')
          localStorage.setItem(
            'kiosk-presentations',
            JSON.stringify({
              current: 'benchmark',
              items: [
                {
                  id: 'benchmark',
                  name: 'Benchmark',
                  source,
                  userNamed: true,
                  updatedAt: 1,
                },
              ],
            }),
          )
        }
      },
      { source },
    )
    const page = await context.newPage()
    if (process.env.EXTRA_CSS)
      await page.addInitScript(css => {
        document.addEventListener('DOMContentLoaded', () => {
          const style = document.createElement('style')
          style.textContent = css
          document.head.append(style)
        })
      }, process.env.EXTRA_CSS)
    if (process.env.CPU && target === 'chromium')
      await (
        await context.newCDPSession(page)
      ).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) })
    const offlineStatus = { available: false }
    await page.route('**/api/chatgpt/status', route => route.fulfill({ json: offlineStatus }))
    const started = Date.now()
    await page.goto(baseURL)
    await page.locator('.workspace:not(.is-loading)').waitFor()
    await page.getByRole('button', { name: 'Benchmark', exact: true }).waitFor()
    await page.getByRole('region', { name: new RegExp('^Slide 1 of ' + count) }).waitFor()
    const readyMs = Date.now() - started
    await page.evaluate(() => document.fonts.ready.then(() => undefined))

    const next = page.getByRole('button', { name: 'Next slide', exact: true })
    const previous = page.getByRole('button', { name: 'Previous slide', exact: true })
    const slideTimes = []
    const searchTimes = []
    const editTimes = []
    const skipped = []

    if (await next.isVisible()) {
      await page.evaluate(() => {
        window.__kioskFrames = []
        let last = performance.now()
        function sample(now) {
          window.__kioskFrames.push(now - last)
          last = now
          window.__kioskFrame = requestAnimationFrame(sample)
        }
        window.__kioskFrame = requestAnimationFrame(sample)
      })
      for (let i = 0; i < samples; i++) {
        const forward = i % 2 === 0
        slideTimes.push(
          await measure(
            page,
            () => (forward ? next : previous).click(),
            '.canvas-slide:not(.kt-leave)',
            'Slide ' + (forward ? 2 : 1) + ' of ' + count + ':',
          ),
        )
        await page.waitForTimeout(300)
      }
    } else {
      skipped.push('slide navigation: buttons hidden')
    }

    const frames = await page.evaluate(() => {
      cancelAnimationFrame(window.__kioskFrame)
      return (window.__kioskFrames || []).slice(1)
    })
    const search = page.getByRole('button', { name: 'Search', exact: true })
    if (await search.isVisible()) {
      for (let i = 0; i < samples; i++) {
        searchTimes.push(await measure(page, () => search.click(), '[role="combobox"]', null))
        await page.keyboard.press('Escape')
        await page.getByRole('dialog', { name: 'Search' }).waitFor({ state: 'hidden' })
      }
    } else {
      skipped.push('search: button hidden')
    }

    const edit = page.getByRole('button', { name: 'Edit', exact: true })
    if (await edit.isVisible()) {
      await edit.click()
      const textarea = page.getByRole('textbox', { name: 'Presentation source' })
      await textarea.focus()
      await textarea.evaluate(el => {
        const at = el.value.indexOf('\n')
        el.setSelectionRange(at, at)
      })
      for (let i = 0; i < samples; i++) {
        const expected = title(1) + 'x'.repeat(i + 1)
        editTimes.push(
          await measure(
            page,
            () => textarea.press('x'),
            'textarea[aria-label="Presentation source"]',
            expected,
            'keydown',
            true,
          ),
        )
      }
    } else {
      skipped.push('editing: button hidden')
    }

    return {
      browser: target,
      variant: process.env.VARIANT || '',
      version: browser.version(),
      profile: profile.name,
      slides: count,
      readyMs,
      navigationMs: slideTimes.length ? summarize(slideTimes) : null,
      searchOpenMs: searchTimes.length ? summarize(searchTimes) : null,
      typingMs: editTimes.length ? summarize(editTimes) : null,
      navigationFrameIntervalMs: frames.length ? summarize(frames) : null,
      framesOver25Ms: frames.filter(ms => ms > 25).length,
      frameCount: frames.length,
      skipped,
    }
  } catch (error) {
    const page = context.pages()[0]
    if (page) {
      console.error(
        await page
          .locator('body')
          .innerText()
          .catch(() => 'No page text'),
      )
      await page.screenshot({ path: 'benchmark-failure.png' }).catch(() => {})
    }
    throw error
  } finally {
    await context.close()
  }
}

const profiles = [{ name: 'desktop', options: { viewport: { width: 1440, height: 900 } } }]
if (target === 'chromium' && !process.env.DESKTOP_ONLY)
  profiles.push({ name: 'mobile-emulated', options: devices['Pixel 7'] })
if (target === 'webkit' && !process.env.DESKTOP_ONLY)
  profiles.push({ name: 'mobile-emulated', options: devices['iPhone 13'] })

const browser = await engine.launch({ channel })
try {
  for (const profile of profiles) {
    for (const count of (process.env.COUNTS || '5,20,40').split(',').map(Number)) {
      console.log(JSON.stringify(await run(browser, profile, count)))
    }
  }
} finally {
  await browser.close()
}
