import { test, expect } from '@playwright/test'

const BASE = process.env.SMOKE_BASE_URL ?? 'http://localhost:3000'

test('home, frameworks, coverage, and course pages render', async ({ page }) => {
  await page.goto(BASE + '/')
  await expect(page.getByRole('heading', { name: 'Curriculum Mapper' })).toBeVisible()

  await page.goto(BASE + '/frameworks')
  await expect(page.getByRole('heading', { name: 'Frameworks' })).toBeVisible()

  await page.goto(BASE + '/coverage')
  await expect(page.getByRole('heading', { name: 'Coverage Matrix' })).toBeVisible()
  await expect(page.getByText('Algebra I')).toBeVisible()

  await page.goto(BASE + '/courses/22222222-2222-2222-2222-222222222222')
  await expect(page.getByRole('heading', { name: 'Algebra I' })).toBeVisible()
  await expect(page.getByText('Export outline (copy into Schoology)')).toBeVisible()
})
