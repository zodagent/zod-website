import { markPathD, runMarkLoop } from './logoMorph.js'
import { startFaviconAnimation } from './favicon.js'
import { pageNav } from './pageNav.js'
import Alpine from 'alpinejs'
import collapse from '@alpinejs/collapse'

Alpine.plugin(collapse)

// OS Detection
function detectOS() {
  const ua = window.navigator.userAgent.toLowerCase()
  if (ua.includes('mac')) return 'mac'
  if (ua.includes('win')) return 'windows'
  if (ua.includes('linux')) return 'linux'
  return 'mac'
}

window.detectOS = detectOS

const os = detectOS()
document.documentElement.setAttribute('data-os', os)

Alpine.data('nav', () => ({
  mobileOpen: false,
  openProduct: false,
  openResources: false,
  toggleMobile() { this.mobileOpen = !this.mobileOpen },
  closeMobile() { this.mobileOpen = false },
}))

// The connectors marketplace (resources/marketplace.html): the list lives in the public repo zodagent/marketplace and is read here
// when the page opens; the page says so when it cannot be reached.
Alpine.data('marketplace', () => ({
  base: 'https://raw.githubusercontent.com/zodagent/marketplace/main',
  repo: 'https://github.com/zodagent/marketplace',
  tab: 'connectors',
  routines: { categories: [], schedules: [], flows: [] },
  rcat: 'All',
  ropen: '',
  items: [],
  perms: {},
  trust: '',
  updated: '',
  loading: true,
  failed: false,
  q: '',
  cat: 'All',
  open: '',
  async init() {
    try {
      const [r, rr] = await Promise.all([
        fetch(`${this.base}/connectors.json`, { cache: 'no-cache' }),
        fetch(`${this.base}/routines.json`, { cache: 'no-cache' }).catch(() => null),
      ])
      if (!r.ok) throw new Error(String(r.status))
      const j = await r.json()
      if (rr && rr.ok) {
        const x = await rr.json()
        this.routines = { categories: x.categories || [], schedules: x.schedules || [], flows: x.flows || [] }
      }
      this.items = Array.isArray(j.connectors) ? j.connectors : []
      this.perms = j.permissions || {}
      this.trust = j.trust || ''
      this.updated = j.updated || ''
    } catch {
      this.failed = true
    }
    this.loading = false
  },
  logo(c) {
    return c.logo ? `${this.base}/${c.logo}` : ''
  },
  get rcats() {
    return ['All', 'Timed', ...this.routines.categories.map((c) => c.name)]
  },
  // every ready-made routine in one list: the timed ones first, then the step lists by category
  get rshown() {
    const q = this.q.trim().toLowerCase()
    const name = (id) => (this.routines.categories.find((c) => c.id === id) || {}).name || 'Other'
    const rows = [
      ...this.routines.schedules.map((t) => ({ key: `s:${t.id}`, icon: t.icon || 'calendar-clock', title: t.title, desc: t.desc, cat: 'Timed', how: t.prompt, kind: 'Runs on a schedule' })),
      ...this.routines.flows.map((f) => ({ key: `f:${f.id}`, icon: 'list-ordered', title: f.name, desc: f.description, cat: name(f.category), how: f.lines.join('\n'), kind: 'Steps' })),
    ]
    return rows.filter((r) => (this.rcat === 'All' || r.cat === this.rcat) && (!q || `${r.title} ${r.desc} ${r.cat}`.toLowerCase().includes(q)))
  },
  show(tab) {
    this.tab = tab
    this.q = ''
  },
  get cats() {
    const n = {}
    for (const c of this.items) n[c.cat || 'Other'] = (n[c.cat || 'Other'] || 0) + 1
    return ['All', ...Object.keys(n).sort((a, b) => (a === 'Apps' ? -1 : b === 'Apps' ? 1 : a.localeCompare(b)))]
  },
  get shown() {
    const q = this.q.trim().toLowerCase()
    return this.items.filter(
      (c) =>
        (this.cat === 'All' || (c.cat || 'Other') === this.cat) &&
        (!q || `${c.name} ${c.desc} ${c.cat} ${c.id}`.toLowerCase().includes(q)),
    )
  },
  run(c) {
    return c.transport === 'http' || c.transport === 'sse' ? c.url : `${c.command} ${c.args || ''}`.trim()
  },
  toggle(id) {
    this.open = this.open === id ? '' : id
  },
}))

// The desktop downloads (resources/download.html): the newest release on the public builds repo, one card per system. A system whose
// app is not attached to the release yet says "Coming soon"; each one appears here the moment someone publishes it with `bun run release`.
Alpine.data('download', () => ({
  api: 'https://api.github.com/repos/zodagent/zod-releases/releases?per_page=40',
  releases: 'https://github.com/zodagent/zod-releases/releases',
  version: '',
  date: '',
  loading: true,
  failed: false,
  mine: '',
  // Many releases are incremental (one system only), so each variant is taken from the newest release that actually has its installer.
  items: [
    { id: 'mac', name: 'macOS', icon: 'apple', note: 'Open the .dmg and drag Zod to Applications. The first time, right-click it and choose Open.', variants: [
      { label: 'Apple Silicon', pick: [/^ZodAgent-macos-arm64\.dmg$/i, /macos-arm64-ZodAgent\.dmg$/i] },
      { label: 'Intel', pick: [/^ZodAgent-macos-x64\.dmg$/i, /macos-x64-ZodAgent\.dmg$/i] },
    ] },
    { id: 'win', name: 'Windows', icon: 'monitor', note: 'Run the installer. Choose this computer or a USB drive.', variants: [
      { label: 'Windows x64', pick: [/^ZodAgent-Setup-.*\.exe$/i, /win-x64-ZodAgent-Setup\.zip$/i] },
    ] },
    { id: 'linux', name: 'Linux', icon: 'terminal', note: 'Unpack it and run the installer inside.', variants: [
      { label: 'x64', pick: [/linux-x64-installer\.tar\.gz$/i, /linux-x64-ZodAgent-Setup\.tar\.gz$/i] },
      { label: 'ARM64', pick: [/linux-arm64-installer\.tar\.gz$/i, /linux-arm64-ZodAgent-Setup\.tar\.gz$/i] },
    ] },
  ],
  get primary() {
    const it = this.items.find((i) => i.id === this.mine)
    const v = it && it.variants.find((x) => x.url)
    return v ? { name: it.name, label: it.variants.length > 1 ? v.label : '', url: v.url, size: v.size, version: v.version } : null
  },
  async init() {
    const ua = `${navigator.userAgent} ${navigator.platform}`
    this.mine = /Mac/i.test(ua) && !/iPhone|iPad/i.test(ua) ? 'mac' : /Win/i.test(ua) ? 'win' : /Linux|X11/i.test(ua) && !/Android/i.test(ua) ? 'linux' : ''
    try {
      const r = await fetch(this.api, { headers: { accept: 'application/vnd.github+json' } })
      if (!r.ok) throw new Error(String(r.status))
      const rows = (await r.json()).filter((x) => !x.draft && !x.prerelease)
      if (!rows.length) throw new Error('none')
      const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '')
      this.version = String(rows[0].tag_name || '').replace(/^v/, '')
      this.date = fmt(rows[0].published_at)
      const mb = (n) => `${Math.max(1, Math.round(n / 1048576))} MB`
      for (const it of this.items) {
        for (const v of it.variants) {
          v.url = ''
          for (const rel of rows) {
            let hit = null
            for (const re of v.pick) {
              hit = (rel.assets || []).find((a) => re.test(a.name))
              if (hit) break
            }
            if (hit) {
              v.url = hit.browser_download_url
              v.file = hit.name
              v.size = mb(hit.size)
              v.version = String(rel.tag_name || '').replace(/^v/, '')
              break
            }
          }
        }
      }
    } catch {
      this.failed = true
    }
    this.loading = false
    this.items.sort((a, b) => (b.id === this.mine) - (a.id === this.mine))
  },
}))

// The changelog (resources/changelog.html): the notes of each release on the public builds repo, newest first. The notes are the version's
// section of the app's CHANGELOG.md, attached by `bun run release`, so this page is up to date the moment a version is published.
Alpine.data('changelog', () => ({
  api: 'https://api.github.com/repos/zodagent/zod-releases/releases?per_page=12',
  releases: 'https://github.com/zodagent/zod-releases/releases',
  list: [],
  loading: true,
  failed: false,
  esc: (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  inline(t) {
    return this.esc(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>')
  },
  async init() {
    try {
      const r = await fetch(this.api, { headers: { accept: 'application/vnd.github+json' } })
      if (!r.ok) throw new Error(String(r.status))
      const rows = await r.json()
      this.list = rows
        .filter((x) => !x.draft && !x.prerelease)
        .map((x) => {
          const lines = String(x.body || '').split('\n').map((l) => l.trim()).filter(Boolean)
          const bullets = lines.filter((l) => /^[-*] /.test(l)).map((l) => this.inline(l.slice(2)))
          const intro = lines.filter((l) => !/^[-*#]/.test(l)).map((l) => this.inline(l)).join(' ')
          return {
            tag: x.tag_name,
            version: String(x.tag_name).replace(/^v/, ''),
            url: x.html_url,
            date: x.published_at ? new Date(x.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '',
            intro,
            bullets: bullets.slice(0, 10),
            more: Math.max(0, bullets.length - 10),
          }
        })
        .filter((x) => x.bullets.length || x.intro)
    } catch {
      this.failed = true
    }
    this.loading = false
  },
}))

Alpine.data('faq', () => ({
  open: null,
  toggle(id) { this.open = this.open === id ? null : id },
}))

Alpine.data('contactForm', () => ({
  name: '',
  email: '',
  company: '',
  teamSize: '',
  phone: '',
  message: '',
  submitted: false,
  // a static site has no server: the message opens in the visitor's email app, ready to send
  submit() {
    const body = 'Name: ' + this.name + '\nEmail: ' + this.email + (this.company ? '\nCompany: ' + this.company : '') + (this.teamSize ? '\nTeam size: ' + this.teamSize : '') + '\n\n' + this.message
    window.location.href = 'mailto:contact@zodagent.com?subject=' + encodeURIComponent('Message from the Zod website') + '&body=' + encodeURIComponent(body)
    this.submitted = true
  }
}))

Alpine.data('versionSelect', () => ({
  open: null,
  toggle(id) { this.open = this.open === id ? null : id },
}))

Alpine.data('modelSelect', () => ({
  open: false,
  selected: 'OpenRouter',
  models: ['OpenRouter', 'OpenAI', 'Groq', 'Together', 'Ollama', 'LM Studio'],
  select(val) { this.selected = val; this.open = false },
  toggle() { this.open = !this.open },
}))

Alpine.data('themeToggle', () => ({
  theme: localStorage.getItem('marketing-theme') || 'light',
  init() {
    this.applyTheme()
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (this.theme === 'system') {
        this.applyTheme()
      }
    })
  },
  setTheme(val) {
    this.theme = val
    localStorage.setItem('marketing-theme', val)
    this.applyTheme()
  },
  applyTheme() {
    const effective = this.theme === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : this.theme
    document.documentElement.setAttribute('data-theme', effective)
  },
}))

// Scroll-triggered fade-in animations
function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view')
        observer.unobserve(entry.target)
      }
    })
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' })

  document.querySelectorAll('.fade-in-section').forEach(el => observer.observe(el))
}

// Skip to content
function initSkipNav() {
  const skipLink = document.querySelector('.skipnav')
  const main = document.querySelector('#main') || document.querySelector('main')
  if (skipLink && main) {
    skipLink.addEventListener('click', (e) => {
      e.preventDefault()
      main.setAttribute('tabindex', '-1')
      main.focus()
    })
  }
}

window.Alpine = Alpine
// the home page's slideshow of every feature: a screenshot of the real app on a wallpaper
Alpine.data('tour', () => ({
  slides: [{"title": "Home", "shot": "home", "text": "Click the box and it opens: pick the model and the folder, jump to search, routines, connectors or settings, or reopen a recent chat.", "href": "/resources/docs/chat"}, {"title": "A chat that does the work", "shot": "chat-allow", "text": "Each tool step is shown in one quiet card, opened to see what it did. Anything that changes something stops at an Allow and Deny card.", "href": "/resources/docs/chat"}, {"title": "Search", "shot": "search", "text": "One bar over chats, routines, connectors and settings, with filters and an Ask Zod row.", "href": "/resources/docs/search"}, {"title": "Routines", "shot": "routines", "text": "What Zod does on its own, with a calendar and the latest runs.", "href": "/resources/docs/routines"}, {"title": "Connectors", "shot": "connectors", "text": "MCP servers and apps, with an Allow, Ask or Off for every tool.", "href": "/resources/docs/connectors"}, {"title": "Settings, by what they do", "shot": "settings", "text": "Tiles for theme, chat, wallpaper, language, your browser, you and the agent, model and backup, or just say what you want.", "href": "/resources/docs/vaults"}, {"title": "Eighteen colour themes", "shot": "settings-theme", "text": "Each theme is one sentence. Press one, or take the colours of your wallpaper.", "href": "/resources/docs/vaults"}, {"title": "Wallpapers", "shot": "wallpaper", "text": "Hundreds of pictures, or describe one. Every folder keeps its own look.", "href": "/resources/docs/vaults"}, {"title": "Model", "shot": "settings-model", "text": "Any OpenAI-compatible model, including a local one.", "href": "/resources/docs/model"}, {"title": "Your browser", "shot": "settings-browser", "text": "Let the agent work in your own Chrome, and decide whether other agents may change things through Zod.", "href": "/resources/docs/extension"}, {"title": "You and the agent", "shot": "settings-agent", "text": "Ask first, Auto or Plan, and what may run without asking. Only you can change these.", "href": "/resources/docs/tools"}, {"title": "Usage", "shot": "usage", "text": "What the model used, by chat and by day.", "href": "/resources/docs/chat"}, {"title": "Keyboard shortcuts", "shot": "shortcuts", "text": "Every shortcut in one list, one key away.", "href": "/resources/docs/shortcuts"}, {"title": "Notifications", "shot": "notifications", "text": "Told once, clearly, with a button to what it is about.", "href": "/resources/docs/vaults"}, {"title": "/tour, /learn and /setup", "shot": "tour", "text": "Ask Zod to show you around, teach you the app or set it up for what you do.", "href": "/resources/docs/getting-started"}],
  index: 0, tick: 0, ms: 6500, pause: false, timer: null,
  walls: ['/images/misc/wallpaper-1.jpg', '/images/misc/wallpaper-2.jpg', '/images/misc/wallpaper-3.jpg', '/images/misc/wallpaper-4.jpg', '/images/misc/wallpaper-5.jpg'],
  groups: { home: 'Everyday', 'chat-allow': 'Everyday', search: 'Everyday', routines: 'It runs on its own', connectors: 'It runs on its own', 'settings-agent': 'You stay in charge', 'settings-browser': 'You stay in charge', 'settings-model': 'You stay in charge', usage: 'You stay in charge', notifications: 'Around the app', settings: 'Make it yours', 'settings-theme': 'Make it yours', wallpaper: 'Make it yours', shortcuts: 'Around the app', tour: 'Around the app' },
  groupOf(i) { return this.groups[this.slides[i].shot] || '' },
  newGroup(i) { return i === 0 || this.groupOf(i) !== this.groupOf(i - 1) },
  get wall() { return this.walls[this.index % this.walls.length] },
  init() { this.schedule(); this.$watch('pause', (p) => { if (p) clearTimeout(this.timer); else { this.tick++; this.schedule() } }) },
  destroy() { clearTimeout(this.timer) },
  // the progress line and the timer start together on every slide
  schedule() { clearTimeout(this.timer); this.timer = setTimeout(() => { if (document.hidden) { this.schedule() } else { this.next() } }, this.ms) },
  go(i) { this.index = i; this.tick++; this.schedule() },
  next() { this.go((this.index + 1) % this.slides.length) },
  prev() { this.go((this.index - 1 + this.slides.length) % this.slides.length) },
}))

Alpine.start()

// the logo moves the way it does in the app: the hexagon and its cutout now and then turn into another regular shape and back
function animateLogos() {
  // the tab icon plays the same mark animation, in the page's own colours (as the app's tab icon does)
  startFaviconAnimation(() => {
    const cs = getComputedStyle(document.documentElement)
    return { bg: cs.getPropertyValue('--color-theme-bg').trim() || '#1b1b1a', fg: cs.getPropertyValue('--color-theme-accent').trim() || '#6cc4d9' }
  })
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.querySelectorAll('path.zlm').forEach((mark) => {
    let seen = true
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { seen = es[0].isIntersecting }).observe(mark.ownerSVGElement)
    const loop = runMarkLoop(
      ({ outerPts, innerPts }) => {
        if (!mark.isConnected) return loop?.stop()
        mark.setAttribute('d', markPathD(outerPts, innerPts))
      },
      { reducedMotion: reduced, active: () => seen },
    )
  })
}

// two-column rows (words beside a picture, a heading beside its blocks): the words are always on the left, the picture or blocks on the right
function alignRows() {
  document.querySelectorAll('main [class*="lg:flex-row"]').forEach((row) => {
    const kids = [...row.children]
    if (kids.length !== 2) return
    const visual = (k) => k.querySelector('img, video, iframe, [data-ui-example], .grid')
    const text = kids.find((k) => !visual(k) && k.querySelector('h1, h2, h3, p'))
    if (text && kids.find((k) => k !== text && visual(k))) { row.dataset.rows = '1'; text.dataset.first = '1' }
  })
}

// on the home page the header's logo waits until the big one in the hero has gone off the top
function heroLogo() {
  const big = document.getElementById('hero-logo'), small = document.getElementById('site-logo')
  if (!big || !small || !('IntersectionObserver' in window)) return
  small.classList.add('logo-hidden')
  const bar = document.getElementById('site-header')
  if (bar) {
    const sync = () => bar.classList.toggle('header-hidden', window.scrollY < 60)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
  }
  new IntersectionObserver((es) => small.classList.toggle('logo-hidden', es[0].isIntersecting), { rootMargin: '-56px 0px 0px 0px' }).observe(big)
}

document.addEventListener('DOMContentLoaded', () => {
  alignRows()
  heroLogo()
  pageNav()
  animateLogos()
  initScrollAnimations()
  initSkipNav()
})
