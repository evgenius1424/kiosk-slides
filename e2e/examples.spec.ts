import { expect, slideList, test } from './fixtures'

test('the start screen links to examples, and an example opens as a share link', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'See examples' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Presentation examples' })).toBeVisible()
  await page.getByRole('link', { name: /Quarterly business review/ }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: 'Quarterly business review presentation example' }),
  ).toBeVisible()
  await expect(page.locator('.example-slide')).toHaveCount(7)
  await page.getByRole('link', { name: 'Open and present' }).click()
  await expect(page.getByText('Share link', { exact: true })).toBeVisible()
  await expect(slideList(page)).toHaveCount(7)
})
