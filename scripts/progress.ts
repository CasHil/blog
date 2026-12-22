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
// It scrolls along with the page. On a phone it's at the bottom of the screen (site.css).
const CARD = 320, GAP = 8
function place(card: HTMLElement, word: HTMLElement) {
  card.removeAttribute('style')
  if (!matchMedia('(min-width: 640px)').matches) return
  const rect = word.getClientRects()[0] ?? word.getBoundingClientRect()
  const height = card.offsetHeight
  const below = rect.bottom + GAP + height < innerHeight || rect.top < height + GAP
  card.style.left = `${Math.max(16, Math.min(rect.left, document.documentElement.clientWidth - CARD - 16)) + scrollX}px`
  card.style.top = `${(below ? rect.bottom + GAP : rect.top - GAP - height) + scrollY}px`
}

// Opens a popover while the pointer is on what it belongs to or on the popover itself. A click or
// tap keeps it open until it's dismissed.
function opens(popup: HTMLElement, sources: HTMLElement[], open: (source: HTMLElement) => void) {
  let pinned = false, timer = 0
  const later = (what: () => void, ms: number) => { clearTimeout(timer); timer = setTimeout(what, ms) }
  const present = (source: HTMLElement) => {
    if (!popup.matches(':popover-open')) popup.showPopover({ source } as ShowPopoverOptions)
    open(source)
  }
  const leave = (e: PointerEvent) => { if (e.pointerType === 'mouse') later(() => { if (!pinned && popup.popover) popup.hidePopover() }, 250) }
  popup.addEventListener('beforetoggle', (e) => { if ((e as ToggleEvent).newState === 'closed') pinned = false })
  popup.addEventListener('pointerenter', () => clearTimeout(timer))
  popup.addEventListener('pointerleave', leave)
  for (const el of sources) {
    el.addEventListener('click', (e) => {
      e.preventDefault()
      clearTimeout(timer)
      present(el)
      pinned = true
      popup.focus({ preventScroll: true })
    })
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !pinned) later(() => present(el), 150) })
    el.addEventListener('pointerleave', leave)
  }
}

// The card a word opens: its own meaning only, copied from the list.
function setUpCard(list: HTMLElement, links: HTMLAnchorElement[], unlock: (term: string) => void) {
  const card = document.createElement('div')
  card.className = 'glossary-card'
  card.popover = 'auto'
  card.tabIndex = -1
  card.setAttribute('role', 'dialog')
  card.setAttribute('aria-label', 'What this word means')
  document.body.append(card)
  opens(card, links, (source) => {
    const id = idOf(source as HTMLAnchorElement)
    unlock(id)
    const meaning = document.createElement('dl')
    for (const el of list.querySelectorAll(`#term-${id} > *`)) meaning.append(el.cloneNode(true))
    card.replaceChildren(meaning)
    place(card, source)
  })
}

// The list: beside the text where there's room (the same width as in site.css), else a panel that
// the button opens.
function setUpList(list: HTMLElement, bar: HTMLElement) {
  const wide = matchMedia('(min-width: 1360px)')
  const fit = () => {
    list.popover = wide.matches ? null : 'auto'
    list.tabIndex = wide.matches ? 0 : -1
  }
  wide.addEventListener('change', fit)
  fit()
  for (const el of [bar, ...list.querySelectorAll<HTMLElement>('[hidden]')]) el.hidden = false
  opens(list, [...bar.querySelectorAll('button')], () => {})
}

function show(unlocked: Set<string>, links: HTMLAnchorElement[]) {
  for (const el of document.querySelectorAll<HTMLElement>('[data-term]')) el.classList.toggle('is-locked', !unlocked.has(el.dataset.term ?? ''))
  for (const a of links) a.classList.toggle('is-locked', !unlocked.has(idOf(a)))
  const n = document.querySelectorAll('[data-term]:not(.is-locked)').length
  for (const el of document.querySelectorAll('[data-unlocked]')) el.textContent = String(n)
  for (const el of document.querySelectorAll('.glossary-bar, .glossary')) el.classList.toggle('is-empty', n === 0)
}

// Returns what unlocks the words the reader has reached.
function glossary(unlocked: Set<string>): (all: boolean) => void {
  const list = document.querySelector<HTMLElement>('#glossary')
  const bar = document.querySelector<HTMLElement>('.glossary-bar')
  // A browser without popovers keeps the whole list.
  if (!list || !bar || !('popover' in HTMLElement.prototype)) return () => {}
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.post a[href^="#term-"]')]
  setUpCard(list, links, (term) => { unlocked.add(term); show(unlocked, links) })
  setUpList(list, bar)
  show(unlocked, links)
  return (all) => {
    const before = unlocked.size
    for (const a of links) if (all || a.getBoundingClientRect().bottom < innerHeight * 0.8) unlocked.add(idOf(a))
    if (unlocked.size === before) return
    show(unlocked, links)
    // The newest word is the last in the list: keep it in view, unless the reader is in the list.
    if (!list.matches(':hover, :focus-within')) list.scrollTop = list.scrollHeight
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
