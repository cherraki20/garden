import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})
await mkdir('.review', { recursive: true })
await page.addInitScript(() =>
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 }),
)
try {
  for (const fallback of [false, true]) {
    await page.goto('http://127.0.0.1:5173/?inspect' + (fallback ? '&fallback' : ''))
    await page.waitForTimeout(1800)
    await page.selectOption('select', { label: 'Name' })
    assert.equal(await page.locator('aside button:first-child').getAttribute('aria-pressed'), 'true')
    await page.waitForTimeout(600)
    await page.screenshot({ path: '.review/' + (fallback ? 'canvas' : 'low') + '.jpg' })
    await page.selectOption('select', { label: 'Explore' })
    await page.waitForTimeout(300)
    await page.mouse.click(40, 720)
    await page.mouse.move(80, 380)
    await page.mouse.down()
    await page.mouse.move(222, 391, { steps: 6 })
    await page.mouse.up()
    await page.setViewportSize({ width: 812, height: 375 })
    await page.waitForTimeout(500)
    assert.equal(await page.locator('.garden').count(), 1)
    await page.setViewportSize({ width: 375, height: 812 })
  }
  assert.deepEqual(errors, [])
  console.log('Reduced motion, low preset, Canvas fallback and orientation smoke tests passed')
} finally {
  await browser.close()
}
