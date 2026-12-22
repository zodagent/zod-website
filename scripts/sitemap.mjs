// Writes src/assets/sitemap.xml from the pages in src/pages: every page except redirects, the investor pitch pages and careers.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = 'src/pages'
const skip = ['/company/investors', '/company/careers']
const urls = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (name.endsWith('.html')) {
      const path = p.slice(root.length).replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/'
      if (!skip.some((s) => path.startsWith(s)) && !/http-equiv="refresh"/.test(readFileSync(p, 'utf-8'))) urls.push(path)
    }
  }
}
walk(root)
urls.sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)))
const day = new Date().toISOString().slice(0, 10)
writeFileSync(
  'src/assets/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>https://www.zodagent.com${u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`,
)
console.log(`sitemap: ${urls.length} pages`)
