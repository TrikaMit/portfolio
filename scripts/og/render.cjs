// Renders the link-preview images and favicon PNGs into public/.
// Run: node scripts/og/render.cjs   (needs Playwright with Chromium)
const { chromium } = require('playwright')
const path = require('node:path')
const root = path.resolve(__dirname, '../..')
const tpl = 'file://' + path.join(__dirname, 'template.html')
const pages = [
  { out: 'public/og/home.png', title: 'Trika Dance', sub: 'Full-stack software engineer. 7 years in React, TypeScript, Node.js and PostgreSQL.' },
  {
    out: 'public/og/workout.png',
    eyebrow: 'Case study',
    title: 'Workout',
    sub: 'A local-first iPhone and Android training and food log, used by two people.',
    shot: '../../public/media/workout/07-player.jpg',
  },
]
;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  for (const p of pages) {
    const qs = new URLSearchParams(Object.entries(p).filter(([k]) => k !== 'out'))
    await page.goto(`${tpl}?${qs}`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: path.join(root, p.out) })
    console.log('wrote', p.out)
  }
  for (const [size, out] of [[32, 'public/favicon-32.png'], [180, 'public/apple-touch-icon.png']]) {
    const pg = await browser.newPage({ viewport: { width: size, height: size } })
    // The touch icon sits on the site's ground colour; iOS masks the corners itself.
    const bg = size === 180 ? '#f4f6f3' : 'transparent'
    const pad = size === 180 ? 18 : 0
    await pg.setContent(`<html><body style="margin:0;background:${bg}"><img src="file://${root}/public/favicon.svg" style="display:block;width:${size - pad * 2}px;height:${size - pad * 2}px;margin:${pad}px"></body></html>`)
    await pg.waitForLoadState('networkidle')
    await pg.screenshot({ path: path.join(root, out), omitBackground: size !== 180 })
    console.log('wrote', out)
  }
  await browser.close()
})()
