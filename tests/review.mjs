import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
})
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e)
})
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') {
    console.log(msg.text().slice(0, 1400))
    if (msg.type() === 'error') errors.push(msg.text())
  }
})
await mkdir('.review', { recursive: true })
const base = 'http://127.0.0.1:5173/?inspect'
async function snap(name, width = 780) {
  await page.waitForTimeout(420)
  const shot = await page.screenshot({ type: 'jpeg', quality: 93 })
  await sharp(shot)
    .resize({ width, withoutEnlargement: true })
    .toFile('.review/' + name + '.jpg')
  console.log(name)
}
async function go(label) {
  await page.selectOption('select', { label })
  await page.waitForTimeout(150)
}
try {
  await page.goto(base)
  await page.waitForSelector('canvas')
  await page.waitForTimeout(3000)
  console.log('renderer', await page.locator('canvas').count())
  await snap('intro', 1366)
  await go('Portrait')
  await snap('ascii')
  await go('Letter')
  await page.waitForTimeout(2000)
  await snap('letter')
  await go('Rose')
  await snap('rose')
  await go('Name')
  await snap('name')
  await go('Explore')
  await snap('garden')
  await page.mouse.click(717, 601)
  await snap('gold')
  if (await page.locator('.memory').count()) await page.click('.memory')
  await page.setViewportSize({ width: 390, height: 844 })
  for (const label of ['Rose', 'Letter', 'Name']) {
    await go(label)
    if (label === 'Letter') await page.waitForTimeout(1700)
    await snap('polish-' + label)
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  if (!process.argv.includes('--quick')) {
    for (const label of [
      'Scattered',
      'Partial',
      'Color',
      'Photo',
      'Memories',
      'Seeds',
      'Stem',
      'Bud',
      'Opening',
      'Frame',
      'Garden',
      'Sunset',
      'Night',
      'Writing',
      'Letter',
    ]) {
      await go(label)
      await snap('scene-' + label)
    }
    for (const [width, height] of [
      [360, 800],
      [375, 812],
      [390, 844],
      [393, 852],
      [430, 932],
      [768, 1024],
      [1366, 768],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height })
      await go('Intro')
      await page.waitForTimeout(1350)
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      await snap('intro' + width)
      if (width === 390)
        for (const label of [
          'Portrait',
          'Photo',
          'Seeds',
          'Rose',
          'Frame',
          'Garden',
          'Night',
          'Name',
          'Explore',
        ]) {
          await go(label)
          await snap('mobile-' + label)
        }
      await go('Letter')
      await page.click('aside button:nth-child(2)')
      await page.waitForTimeout(2100)
      await snap('letter' + width)
      await page.click('.action')
      await page.click('nav button:last-child')
      await page.waitForSelector('.film')
      await page.click('.sound')
      await page.click('.sound')
    }
    await page.goto(base + '&fallback')
    await go('Explore')
    await snap('fallback')
  }
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
