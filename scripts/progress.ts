// Stryker disable all: browser code (scrolling, localStorage, a popover), which node:test can't
// run. lint/glossary-check.ts tests it in a browser; the markup is tested in test/glossary.test.ts.
// What a reader has reached, kept in this browser only (localStorage, nothing is sent):
//   blog.progress = { "<slug>": { "terms": ["peak", …], "read": true } }
// On a post, a glossary term unlocks when the reader scrolls to the link that introduces it, and
// the end of the article unlocks the rest. Unlocked terms stay unlocked. A post counts as read at
// its end after half a minute, so following a link to the sources doesn't count. The home page and
// the series pages mark the posts that were read.
type Progress = Record<string, { terms?: string[], read?: boolean }>
const KEY = 'blog.progress', READ_AFTER = 30_000

// Storage can be off or full (private windows): the glossary then works for this visit only.
const load = (): Progress => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { return {} }
}
// Read again before every write, so a second tab's progress isn't lost.
function save(slug: string, terms: Iterable<string>, read: boolean) {
  const all = load()
  const old = all[slug] ?? {}
  all[slug] = { terms: [...new Set([...(old.terms ?? []), ...terms])], read: read || old.read === true }
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* works for this visit only */ }
}

function markRead() {
  const all = load()
  for (const time of document.querySelectorAll<HTMLElement>('time[data-post]')) {
    if (all[time.dataset.post ?? '']?.read) time.insertAdjacentHTML('afterend', ' · <span class="read-mark">Read</span>')
  }
}

const idOf = (a: HTMLAnchorElement) => a.hash.slice('#term-'.length)

// Puts the card with one meaning right under its word, or above it near the bottom of the window.
// It scrolls along with the page.
const CARD = 320, GAP = 8
function place(panel: HTMLElement, word: HTMLElement) {
  const rect = word.getClientRects()[0] ?? word.getBoundingClientRect()
  const height = panel.offsetHeight
  const below = rect.bottom + GAP + height < innerHeight || rect.top < height + GAP
  panel.style.left = `${Math.max(16, Math.min(rect.left, document.documentElement.clientWidth - CARD - 16)) + scrollX}px`
  panel.style.top = `${(below ? rect.bottom + GAP : rect.top - GAP - height) + scrollY}px`
}

// The section after the article becomes the panel. A word opens its own meaning only, the bar's
// button every word so far. Hovering opens it until the pointer leaves the word and the panel, a
// click or tap until it's dismissed.
function setUpPanel(panel: HTMLElement, bar: HTMLElement, unlock: (term: string) => void) {
  let pinned = false, timer = 0
  const later = (what: () => void, ms: number) => { clearTimeout(timer); timer = setTimeout(what, ms) }
  const open = (source: HTMLElement) => {
    const id = source instanceof HTMLAnchorElement ? idOf(source) : ''
    if (id) unlock(id)
    for (const el of panel.querySelectorAll('dl > div')) el.classList.toggle('is-asked', el.id === `term-${id}`)
    panel.classList.toggle('is-one', Boolean(id))
    panel.removeAttribute('style')
    if (!panel.matches(':popover-open')) panel.showPopover({ source } as ShowPopoverOptions)
    if (id && matchMedia('(min-width: 640px)').matches) place(panel, source)
  }
  const pin = (source: HTMLElement) => {
    clearTimeout(timer)
    open(source)
    pinned = true
    panel.focus({ preventScroll: true })
  }
  const leave = () => later(() => { if (!pinned) panel.hidePopover() }, 250)

  panel.popover = 'auto'
  panel.tabIndex = -1
  panel.addEventListener('beforetoggle', (e) => { if ((e as ToggleEvent).newState === 'closed') pinned = false })
  panel.addEventListener('pointerenter', () => clearTimeout(timer))
  panel.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leave() })
  for (const el of [bar, ...panel.querySelectorAll<HTMLElement>('[hidden]')]) el.hidden = false
  for (const el of document.querySelectorAll<HTMLElement>('.post a[href^="#term-"], .glossary-words a, .glossary-bar button')) {
    el.addEventListener('click', (e) => { e.preventDefault(); pin(el) })
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !pinned) later(() => open(el), 150) })
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') leave() })
  }
}

function show(unlocked: Set<string>) {
  for (const el of document.querySelectorAll<HTMLElement>('[data-term]')) el.classList.toggle('is-locked', !unlocked.has(el.dataset.term ?? ''))
  for (const a of document.querySelectorAll<HTMLAnchorElement>('.post a[href^="#term-"]')) a.classList.toggle('is-locked', !unlocked.has(idOf(a)))
  const n = document.querySelectorAll('#glossary [data-term]:not(.is-locked)').length
  for (const el of document.querySelectorAll('[data-unlocked]')) el.textContent = String(n)
  document.querySelector('.glossary-bar')?.classList.toggle('is-empty', n === 0)
}

// A word unlocks: a marker strokes over it (is-new, in site.css), and beside the contents a copy
// hops over to the glossary, which bounces when it lands. On a phone the button is out of sight,
// so there it's the stroke only.
const HOP = 800
function celebrate(word: HTMLAnchorElement, delay: number) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  word.style.setProperty('--delay', `${delay}ms`)
  word.classList.add('is-new')
  const count = document.querySelector<HTMLElement>('.glossary-bar .count')
  const listed = document.querySelector<HTMLElement>(`.glossary-words [data-term="${idOf(word)}"]`)
  if (!count || !matchMedia('(min-width: 1200px)').matches) return
  const from = word.getBoundingClientRect(), to = (listed?.offsetWidth ? listed : count).getBoundingClientRect()
  const copy = document.createElement('span')
  copy.className = 'glossary-hop'
  copy.setAttribute('aria-hidden', 'true')
  copy.textContent = word.textContent
  copy.style.left = `${from.left}px`
  copy.style.top = `${from.top}px`
  document.body.append(copy)
  const x = to.left - from.left, y = to.top - from.top
  const timing = { duration: HOP, delay: delay + 350, fill: 'backwards' } as const
  copy.animate([
    { transform: 'none', opacity: 0, easing: 'ease-out' },
    { transform: `translate(${x * 0.4}px, ${Math.min(0, y) - 70}px) rotate(-8deg)`, opacity: 1, offset: 0.45, easing: 'ease-in' },
    { transform: `translate(${x}px, ${y}px) scale(0.8)`, opacity: 1 },
  ], { ...timing, fill: 'both' }).finished.finally(() => copy.remove())
  listed?.animate([{ opacity: 0 }, { opacity: 0 }], timing)
  const bounce = [{ transform: 'none' }, { transform: 'scale(1.25) rotate(-3deg)' }, { transform: 'scale(0.95)' }, { transform: 'none' }]
  for (const el of [listed, count]) el?.animate(bounce, { duration: 350, delay: delay + 350 + HOP, easing: 'ease-out' })
}

// Returns what unlocks the words the reader has reached.
function glossary(unlocked: Set<string>): (all: boolean) => void {
  const panel = document.querySelector<HTMLElement>('#glossary')
  const bar = document.querySelector<HTMLElement>('.glossary-bar')
  // A browser without popovers keeps the plain section after the article.
  if (!panel || !bar || !('popover' in HTMLElement.prototype)) return () => {}
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.post a[href^="#term-"]')]
  setUpPanel(panel, bar, (term) => { unlocked.add(term); show(unlocked) })
  show(unlocked)
  return (all) => {
    const fresh = links.filter((a) => !unlocked.has(idOf(a)) && (all || a.getBoundingClientRect().bottom < innerHeight * 0.8))
    if (!fresh.length) return
    for (const a of fresh) unlocked.add(idOf(a))
    show(unlocked)
    // Words that went by in one jump unlock without a show.
    fresh.filter((a) => a.getBoundingClientRect().top > 0).forEach((a, i) => celebrate(a, i * 180))
  }
}

// On a phone the button stays out of the way while reading on: it shows on the way back up and at
// the end (scripts/site.css).
let lastY = scrollY
function hideWhileReading(end: boolean) {
  if (!end && Math.abs(scrollY - lastY) <= 8) return
  document.querySelector('.glossary-bar')?.classList.toggle('is-away', !end && scrollY >= lastY)
  lastY = scrollY
}

function follow(slug: string, article: HTMLElement) {
  const { terms, read: wasRead } = load()[slug] ?? {}
  const unlocked = new Set(terms)
  let read = wasRead === true, saved = unlocked.size
  const reach = glossary(unlocked)
  const check = () => {
    const end = article.getBoundingClientRect().bottom < innerHeight
    reach(end || read)
    const readNow = !read && end && performance.now() > READ_AFTER
    read ||= readNow
    if (unlocked.size > saved || readNow) save(slug, unlocked, read)
    saved = unlocked.size
    hideWhileReading(end)
  }
  addEventListener('scroll', check, { passive: true })
  addEventListener('resize', check)
  setTimeout(check, READ_AFTER)
  document.querySelector('.glossary-bar')?.classList.add('is-away')
  check()
}

const slug = document.querySelector<HTMLElement>('.post-grid')?.dataset.slug
const article = document.querySelector<HTMLElement>('article.post')
if (slug && article) follow(slug, article)
else markRead()
