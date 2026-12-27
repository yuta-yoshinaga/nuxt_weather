import { expect, test as base } from '@playwright/test'

export const test = base.extend({
  page: async ({ page }, use) => {
    const pageErrors: Error[] = []
    page.on('pageerror', error => pageErrors.push(error))
    await use(page)
    expect(pageErrors).toEqual([])
  }
})

export { expect }
