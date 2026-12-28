import { defineConfig } from 'vite'
import { readFileSync, existsSync } from 'fs'
import { resolve, dirname, extname } from 'path'
import { fileURLToPath } from 'url'
import tailwindcss from '@tailwindcss/vite'

const __dirname = dirname(fileURLToPath(import.meta.url))
const pagesDir = resolve(__dirname, 'src/pages')

const INCLUDE_RE = /<!--\s*@import\s+"([^"]+)"\s*-->/g

function resolveIncludes(html, baseDir, depth = 0) {
  if (depth > 10) throw new Error('Max include depth (10) exceeded')
  return html.replace(INCLUDE_RE, (match, filePath) => {
    const fullPath = resolve(baseDir, filePath)
    let content = readFileSync(fullPath, 'utf-8')
    content = resolveIncludes(content, dirname(fullPath), depth + 1)
    return content
  })
}

const htmlPartialsPlugin = {
  name: 'vite-plugin-html-partials',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('.html') && !id.includes('node_modules')) {
      const result = resolveIncludes(code, process.cwd())
      if (result !== code) {
        return { code: result, map: null }
      }
    }
  },
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      return resolveIncludes(html, process.cwd())
    }
  },
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const pathname = req.url.includes('?') ? req.url.slice(0, req.url.indexOf('?')) : req.url
      const url = pathname === '/' ? '/index.html' : pathname
      const cleanUrl = url.endsWith('/') ? url + 'index.html' : url

      const candidates = cleanUrl.endsWith('.html')
        ? [cleanUrl]
        : [cleanUrl + '.html', cleanUrl + '/index.html']

      for (const candidate of candidates) {
        const pagePath = resolve(pagesDir, candidate.slice(1))
        if (existsSync(pagePath)) {
          req.url = '/src/pages' + candidate
          break
        }
      }
      next()
    })
  },
  handleHotUpdate({ file, server }) {
    if (extname(file) === '.html') {
      server.ws.send({ type: 'full-reload' })
      return []
    }
  }
}


// Per page: its own title card, description and canonical address (src/seo.json holds the words); a page that is only a pitch deck is kept out of search.
const seoWords = JSON.parse(readFileSync(resolve(__dirname, 'src/seo.json'), 'utf-8'))
const SITE = 'https://www.zodagent.com'
const attr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
const seoPlugin = {
  name: 'zod-seo',
  transformIndexHtml: {
    order: 'post',
    handler(html, ctx) {
      const rel = ctx.filename ? ctx.filename.slice(pagesDir.length).replace(/\\/g, '/') : '/index.html'
      const path = rel.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '') || '/'
      const words = seoWords[path] || {}
      let out = html
      if (words.title) out = out.replace(/<title>[^<]*<\/title>/, `<title>${attr(words.title)}</title>`)
      const title = (out.match(/<title>([^<]*)<\/title>/) || [])[1]
      const set = (re, tag) => (out = re.test(out) ? out.replace(re, tag) : out)
      if (title && path !== '/') {
        set(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${attr(title)}" />`)
        set(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${attr(title)}" />`)
      }
      if (words.description) {
        set(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${attr(words.description)}" />`)
        set(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${attr(words.description)}" />`)
        set(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${attr(words.description)}" />`)
      }
      const extra = [`<link rel="canonical" href="${SITE}${path === '/' ? '/' : path}" />`, `<meta property="og:url" content="${SITE}${path === '/' ? '/' : path}" />`]
      if (path.startsWith('/company/investors')) extra.push('<meta name="robots" content="noindex" />')
      return out.replace('</head>', `${extra.join('\n')}\n</head>`)
    },
  },
}

const pages = {
  index: 'index.html',
  'contact-sales': 'contact-sales.html',
  // Product
  product: 'product/index.html',
  'product-systems': 'product/systems.html',
  'product-daemon': 'product/daemon.html',
  'product-extension': 'product/extension.html',
  'product-features': 'product/features.html',
  'book-a-demo': 'book-a-demo.html',
  'product-enterprise': 'product/enterprise.html',
  // Resources
  changelog: 'resources/changelog.html',
  blog: 'resources/blog.html',
  'blog-what-asks-first-means': 'resources/blog/what-asks-first-means.html',
  'blog-why-local-first-matters-for-ai-agents': 'resources/blog/why-local-first-matters-for-ai-agents.html',
  'blog-connecting-an-mcp-server': 'resources/blog/connecting-an-mcp-server.html',
  'blog-reading-the-routines-calendar': 'resources/blog/reading-the-routines-calendar.html',
  'blog-making-your-first-routine': 'resources/blog/making-your-first-routine.html',
  'blog-running-zod-with-ollama': 'resources/blog/running-zod-with-ollama.html',
  research: 'resources/research.html',
  download: 'resources/download.html',
  marketplace: 'resources/marketplace.html',
  prompts: 'resources/prompts.html',
  docs: 'resources/docs/index.html',
  'docs-getting-started': 'resources/docs/getting-started.html',
  'docs-model': 'resources/docs/model.html',
  'docs-chat': 'resources/docs/chat.html',
  'docs-agents': 'resources/docs/agents.html',
  'docs-routines': 'resources/docs/routines.html',
  'docs-search': 'resources/docs/search.html',
  'docs-tools': 'resources/docs/tools.html',
  'docs-connectors': 'resources/docs/connectors.html',
  'docs-extension': 'resources/docs/extension.html',
  'docs-daemon': 'resources/docs/daemon.html',
  'docs-vaults': 'resources/docs/vaults.html',
  'docs-shortcuts': 'resources/docs/shortcuts.html',
  'docs-troubleshooting': 'resources/docs/troubleshooting.html',
  help: 'resources/help.html',
  learn: 'resources/learn.html',
  status: 'resources/status.html',
  community: 'resources/community/index.html',
  'community-events': 'resources/community/events.html',
  'community-ambassador': 'resources/community/ambassador.html',
  'community-campus-lead': 'resources/community/campus-lead.html',
  // Company
  careers: 'company/careers/index.html',
  'careers-openings': 'company/careers/openings.html',
  students: 'company/students.html',
  brand: 'company/brand.html',
  // Investors: the pitch, one slide per page
  investors: 'company/investors/index.html',
  'investors-cover': 'company/investors/cover.html',
  'investors-problem': 'company/investors/problem.html',
  'investors-solution': 'company/investors/solution.html',
  'investors-market': 'company/investors/market.html',
  'investors-competition': 'company/investors/competition.html',
  'investors-product': 'company/investors/product.html',
  'investors-advantages': 'company/investors/advantages.html',
  'investors-features': 'company/investors/features.html',
  'investors-traction': 'company/investors/traction.html',
  'investors-business-model': 'company/investors/business-model.html',
  'investors-forecast': 'company/investors/forecast.html',
  'investors-raise': 'company/investors/raise.html',
  'investors-use-of-funds': 'company/investors/use-of-funds.html',
  'investors-team': 'company/investors/team.html',
  'investors-advisors': 'company/investors/advisors.html',
  'investors-thank-you': 'company/investors/thank-you.html',
  // Legal
  'terms-of-service': 'legal/terms-of-service.html',
  privacy: 'legal/privacy.html',
  'data-use': 'legal/data-use.html',
  security: 'legal/security.html',
  'cookie-policy': 'legal/cookie-policy.html',
  'acceptable-use': 'legal/acceptable-use.html',
  disclaimer: 'legal/disclaimer.html',
  imprint: 'legal/imprint.html',
  dmca: 'legal/dmca.html',
}

export default defineConfig({
  plugins: [
    htmlPartialsPlugin,
    seoPlugin,
    tailwindcss()
  ],
  appType: 'mpa',
  publicDir: 'src/assets',
  base: process.env.BASE_URL || '/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(
        Object.entries(pages).map(([key, path]) => [key.replace(/-/g, ''), resolve(pagesDir, path)])
      )
    }
  },
  server: {
    open: true,
  },
})
