// After `vite build`: give each top-level route its own HTML file with its own
// title, description, canonical URL and link-preview tags, from
// src/data/meta.json. GitHub Pages has no SPA fallback, so /projects is served
// from dist/projects.html; it used to be a byte copy of index.html, which gave
// the case study the home page's canonical URL and preview.
import { readFileSync, writeFileSync } from 'node:fs'

const meta = JSON.parse(readFileSync(new URL('../src/data/meta.json', import.meta.url), 'utf8'))
const dist = new URL('../dist/', import.meta.url)
const template = readFileSync(new URL('index.html', dist), 'utf8')
const block = /<!-- page-meta -->[\s\S]*?<!-- \/page-meta -->/

if (!block.test(template)) throw new Error('dist/index.html has no <!-- page-meta --> block')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

for (const page of Object.values(meta.pages)) {
  const url = meta.site + page.path
  const image = meta.site + page.image
  const tags = [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(meta.siteName)}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.ogDescription)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(page.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
    `<meta name="twitter:description" content="${esc(page.ogDescription)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    `<meta name="twitter:image:alt" content="${esc(page.imageAlt)}" />`,
  ].join('\n    ')
  writeFileSync(new URL(page.file, dist), template.replace(block, tags))
  console.log(`wrote dist/${page.file}`)
}
