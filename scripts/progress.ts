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

// The section after the article becomes the panel. A word opens its own meaning only, the bar's
// button every word so far.
function setUpPanel(panel: HTMLElement, bar: HTMLElement, unlock: (term: string) => void) {
  panel.popover = 'auto'
  panel.tabIndex = -1
  panel.addEventListener('toggle', (e) => {
    if ((e as ToggleEvent).newState === 'closed') panel.classList.remove('is-one')
  })
  for (const el of [bar, ...panel.querySelectorAll<HTMLElement>('[hidden]')]) el.hidden = false
  for (const a of document.querySelectorAll<HTMLAnchorElement>('.post a[href^="#term-"], .glossary-words a')) {
    a.addEventListener('click', (e) => {
      e.preventDefault()
      unlock(idOf(a))
      for (const el of panel.querySelectorAll('dl > div')) el.classList.toggle('is-asked', el.id === `term-${idOf(a)}`)
      panel.classList.add('is-one')
      if (!panel.matches(':popover-open')) panel.showPopover({ source: a } as ShowPopoverOptions)
      panel.focus({ preventScroll: true })
    })
  }
}

const say = (selector: string, text: string) => { for (const el of document.querySelectorAll(selector)) el.textContent = text }

function show(unlocked: Set<string>, total: number) {
  for (const el of document.querySelectorAll<HTMLElement>('[data-term]')) el.classList.toggle('is-locked', !unlocked.has(el.dataset.term ?? ''))
  const n = document.querySelectorAll('#glossary [data-term]:not(.is-locked)').length
  say('[data-unlocked]', String(n))
  say('.glossary-left', n === total ? `All ${n} words unlocked.` : `${n} of ${total} words. The rest unlock as you read.`)
  document.querySelector('.glossary-bar')?.classList.toggle('is-empty', n === 0)
}

// Returns what unlocks the words the reader has reached.
function glossary(unlocked: Set<string>): (all: boolean) => void {
  const panel = document.querySelector<HTMLElement>('#glossary')
  const bar = document.querySelector<HTMLElement>('.glossary-bar')
  // A browser without popovers keeps the plain section after the article.
  if (!panel || !bar || !('popover' in HTMLElement.prototype)) return () => {}
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.post a[href^="#term-"]')]
  setUpPanel(panel, bar, (term) => { unlocked.add(term); show(unlocked, links.length) })
  show(unlocked, links.length)
  return (all) => {
    const before = unlocked.size
    for (const a of links) if (all || a.getBoundingClientRect().bottom < innerHeight * 0.8) unlocked.add(idOf(a))
    if (unlocked.size > before) show(unlocked, links.length)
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
