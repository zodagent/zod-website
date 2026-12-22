// The app's message navigator, for pages: a quiet "3 / 9 Sections" line at the bottom right that opens the app's "Messages" panel,
// here listing the page's own sections. Same panel (dark rounded sheet, title and count, hairline, two-line rows with a bar on the left,
// the one you are on lit, a number on the right, a thin scroll bar), same prev / next steps. It is on every page that has three or more sections.
export function pageNav() {
  const heads = [...document.querySelectorAll('main h2')].filter((h) => h.offsetParent !== null && h.textContent.trim().length > 1)
  if (heads.length < 3 || document.getElementById('pn')) return
  heads.forEach((h, i) => { if (!h.id) h.id = 'sec-' + (i + 1) })

  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e }
  const root = el('div', 'pn'); root.id = 'pn'

  const trigger = el('button', 'pn-trigger'); trigger.type = 'button'; trigger.setAttribute('aria-haspopup', 'dialog'); trigger.setAttribute('aria-expanded', 'false')
  const pos = el('span', 'pn-pos'), lab = el('span', 'pn-lab', 'Sections')
  trigger.append(pos, lab)

  const panel = el('div', 'pn-panel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Sections on this page'); panel.hidden = true
  const head = el('div', 'pn-head')
  const title = el('span', 'pn-title', 'Sections'), count = el('span', 'pn-count', String(heads.length))
  const steps = el('span', 'pn-steps')
  const prev = el('button', 'pn-step', 'Previous'), next = el('button', 'pn-step', 'Next'), close = el('button', 'pn-step', 'Close')
  ;[prev, next, close].forEach((b) => (b.type = 'button'))
  steps.append(prev, next, close)
  head.append(title, count, steps)
  const list = el('ul', 'pn-list')
  const rows = heads.map((h, i) => {
    const li = el('li'), a = el('a', 'pn-row'); a.href = '#' + h.id
    a.append(el('span', 'pn-bar'))
    const t = el('span', 'pn-text')
    t.append(el('span', 'pn-k', 'Section ' + (i + 1)), el('span', 'pn-t', h.textContent.trim()))
    a.append(t, el('span', 'pn-n', String(i + 1)))
    a.addEventListener('click', (e) => { e.preventDefault(); go(i); setOpen(false) })
    li.append(a); list.append(li)
    return a
  })
  panel.append(head, el('div', 'pn-rule'), list)
  root.append(panel, trigger)
  document.body.append(root)

  let cur = 0
  const header = () => { const b = document.getElementById('site-header'); return b && !b.classList.contains('header-hidden') ? b.offsetHeight : 0 }
  const go = (i) => {
    const t = heads[Math.max(0, Math.min(heads.length - 1, i))]
    window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 72, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }
  const setOpen = (on) => { panel.hidden = !on; trigger.setAttribute('aria-expanded', String(on)); if (on) rows[cur].scrollIntoView({ block: 'nearest' }) }
  const sync = () => {
    let c = 0
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top <= 140) c = i })
    cur = c
    pos.textContent = c + 1 + ' / ' + heads.length
    rows.forEach((r, i) => r.classList.toggle('is-on', i === c))
    root.classList.toggle('is-away', window.scrollY < 60)
  }
  trigger.addEventListener('click', () => setOpen(panel.hidden))
  close.addEventListener('click', () => setOpen(false))
  prev.addEventListener('click', () => go(cur > 0 && heads[cur].getBoundingClientRect().top < -8 ? cur : cur - 1))
  next.addEventListener('click', () => go(cur + 1))
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); trigger.focus() } })
  document.addEventListener('click', (e) => { if (!panel.hidden && !root.contains(e.target)) setOpen(false) })
  window.addEventListener('scroll', sync, { passive: true })
  window.addEventListener('resize', sync)
  sync()
}
