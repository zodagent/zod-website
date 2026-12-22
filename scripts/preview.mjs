// Serves dist/ the way the live host does: /product and /product/ both open product/index.html, /product/features opens features.html.
// (vite preview does not map a folder without its trailing slash, so /product and /resources/docs gave a 404 locally.)
//   node scripts/preview.mjs [port]      (default 4173)
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'

const ROOT = join(import.meta.dirname, '..', 'dist')
const PORT = Number(process.argv[2] || process.env.PORT || 4173)
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml' }
const isFile = (p) => existsSync(p) && statSync(p).isFile()
const isDir = (p) => existsSync(p) && statSync(p).isDirectory()

createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  const path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '')
  const file = join(ROOT, path)
  if (!file.startsWith(ROOT)) return res.writeHead(403).end('no')
  let target = null
  if (isDir(file)) {
    if (!url.pathname.endsWith('/')) return res.writeHead(301, { location: `${url.pathname}/${url.search}` }).end()
    target = join(file, 'index.html')
  } else if (isFile(file)) target = file
  else if (isFile(`${file}.html`)) target = `${file}.html`
  if (!target || !isFile(target)) {
    const page = join(ROOT, '404.html')
    return res.writeHead(404, { 'content-type': TYPES['.html'] }).end(isFile(page) ? readFileSync(page) : 'Not found')
  }
  res.writeHead(200, { 'content-type': TYPES[extname(target)] || 'application/octet-stream' }).end(readFileSync(target))
}).listen(PORT, '127.0.0.1', () => console.log(`http://127.0.0.1:${PORT}/`))
