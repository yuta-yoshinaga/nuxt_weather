import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const publicDirectory = fileURLToPath(new URL('../public/', import.meta.url))
const source = `file://${resolve(publicDirectory, 'icon.svg')}`
const browser = await chromium.launch()

try {
  const page = await browser.newPage()
  await page.goto(source)
  for (const [filename, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
    await page.setViewportSize({ width: size, height: size })
    await page.screenshot({ path: resolve(publicDirectory, filename), type: 'png' })
  }
} finally {
  await browser.close()
}
