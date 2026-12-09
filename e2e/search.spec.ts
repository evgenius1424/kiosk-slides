import { expect, openSaved, shownSlide, slideList, test, three } from './fixtures'

test.beforeEach(async ({ page }) => {
  await openSaved(
    page,
    { id: 'mine', name: 'Three slides', source: three },
    { id: 'other', name: 'Other talk', source: '# Other\n' },
  )
})

test('jumps to a slide from search', async ({ page }) => {
  await page.keyboard.press('ControlOrMeta+k')
  const search = page.getByRole('dialog', { name: 'Search' })
  await search.getByRole('combobox').fill('three')
  await page.keyboard.press('Enter')
  await expect(search).toBeHidden()
  await expect(page).toHaveURL(/#3$/)
  await expect(shownSlide(page)).toContainText('Three')
})

test('opens another presentation from search', async ({ page }) => {
  await page.getByRole('button', { name: 'Search' }).click()
  await page.getByRole('option', { name: 'Other talk' }).click()
  await expect(slideList(page)).toHaveCount(1)
})

test('runs an action from search and closes on Escape', async ({ page }) => {
  await page.keyboard.press('ControlOrMeta+k')
  await page.getByRole('combobox').fill('shortcuts')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Make yourself at home.' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.keyboard.press('ControlOrMeta+k')
  await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Search' })).toBeHidden()
})
