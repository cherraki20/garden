import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({
  viewport: { width: 393, height: 852 },
  hasTouch: true,
  isMobile: true,
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})
await page.addInitScript(() => {
  const Native = window.AudioContext
  window.AudioContext = class extends Native {
    constructor(...args) {
      super(...args)
      window.audio = this
      window.created = (window.created || 0) + 1
    }
    createMediaElementSource(track) {
      const source = super.createMediaElementSource(track)
      window.track = track
      window.tracks = (window.tracks || 0) + 1
      window.meter = this.createAnalyser()
      source.connect(window.meter)
      return source
    }
  }
})
try {
  await page.goto(process.env.SITE || 'http://127.0.0.1:5173/')
  await page.waitForSelector('canvas')
  await page.waitForTimeout(2000)
  assert.equal(await page.evaluate(() => window.created), undefined)
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  assert.equal(await page.locator('.date').textContent(), 'December 7, 2023')
  assert.match(await page.locator('.call').textContent(), /Tap the screen, Hanouda/)
  if (process.argv.includes('--short')) {
    await page.keyboard.press('i')
    await page.selectOption('select', { label: 'Letter' })
  } else {
    await page.tap('.invitation')
    await page.waitForTimeout(2400)
    assert.equal(await page.evaluate(() => window.audio.state), 'running')
    await page.waitForFunction(() => {
      if (!window.track || window.track.paused || window.track.currentTime < 0.5) return false
      const samples = new Float32Array(window.meter.fftSize)
      window.meter.getFloatTimeDomainData(samples)
      return samples.some((sample) => Math.abs(sample) > 0.001)
    }, null, { timeout: 10000 })
    assert.equal(await page.evaluate(() => new URL(window.track.currentSrc).pathname), '/music/golden-brown.mp3')
    assert.equal(await page.evaluate(() => window.track.loop), true)
    await page.tap('aside button:nth-child(2)')
    await page.waitForTimeout(550)
    assert.equal(await page.evaluate(() => window.audio.state), 'suspended')
    assert.equal(await page.evaluate(() => window.track.paused), true)
    const songTime = await page.evaluate(() => window.track.currentTime)
    const progress = () => page.locator('.progress').evaluate((el) => el.style.transform)
    const at = await progress()
    await page.waitForTimeout(450)
    assert.equal(await progress(), at)
    await page.tap('aside button:nth-child(2)')
    await page.waitForTimeout(900)
    assert.notEqual(await progress(), at)
    assert.ok((await page.evaluate(() => window.track.currentTime)) > songTime)
    await page.tap('.sound')
    assert.equal(await page.locator('.sound').getAttribute('aria-pressed'), 'false')
    await page.tap('.sound')
    console.log('Golden Brown playback, signal, pause, resume and mute controls passed')
    await page.waitForSelector('article', { timeout: 115000 })
  }
  assert.equal(await page.locator('article').count(), 1)
  assert.equal(await page.locator('article p').first().textContent(), 'Hanoudati,')
  assert.match(await page.locator('article').textContent(), /December 7, 2023/)
  assert.match(await page.locator('.action').textContent(), /Explore the garden/)
  await page.waitForFunction(() => document.querySelector('main')?.classList.contains('garden'), null, {
    timeout: 10000,
  })
  assert.equal(await page.locator('article').count(), 0)
  await page.tap('nav button:first-child')
  await page.waitForSelector('article')
  await page.tap('.action')
  await page.waitForTimeout(500)
  await page.screenshot({ path: '.review/touch.jpg' })
  console.log(
    await page.evaluate(() => [innerWidth, innerHeight, document.elementFromPoint(224, 650)?.tagName]),
  )
  await page.touchscreen.tap(224, 650)
  await page.waitForTimeout(1100)
  await page.screenshot({ path: '.review/touched.jpg' })
  await page.waitForSelector('.memory', { timeout: 4000 })
  assert.match(await page.locator('.memory').innerText(), /I’d still choose you\./)
  await page.tap('.memory')
  await page.touchscreen.tap(77, 554)
  await page.waitForSelector('.memory canvas', { timeout: 4000 })
  await page.tap('.memory')
  await page.tap('nav button:first-child')
  await page.tap('.action')
  await page.tap('nav button:last-child')
  await page.waitForTimeout(1100)
  assert.equal(await page.evaluate(() => window.created), 1)
  assert.equal(await page.evaluate(() => window.tracks), 1)
  assert.ok(await page.evaluate(() => !window.track.paused && window.track.currentTime < 5))
  assert.equal(await page.locator('.film').count(), 1)
  console.log('Film, letter, golden flower, memory, reopening and replay passed')
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
