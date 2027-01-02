import { expect, test } from '@playwright/test'

test('production preview renders after going offline and reloading', async ({ page, context }) => {
  const response = await page.goto('./')
  expect(response?.headers().vary).toMatch(/origin/i)
  await expect(page.getByRole('heading', { name: 'Set up your maid' })).toBeVisible()

  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await expect(page.getByText('Works offline')).toBeVisible()

  await context.setOffline(true)
  await page.reload()

  await expect(page.getByRole('heading', { name: 'Set up your maid' })).toBeVisible()
  await expect(page.locator('#root')).toContainText('Add one maid to get started.')
})
