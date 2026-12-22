// Stryker disable all: browser code (scrolling, localStorage, a popover), which node:test can't
// run. lint/glossary-check.ts tests it in a browser; the markup is tested in test/glossary.test.ts.
// Two things: the card with a word's meaning, and which posts a reader finished, kept in this
// browser only (localStorage, nothing is sent):
//   blog.progress = { "<slug>": { "read": true } }
// A post counts as read at its end after half a minute, so following a link to the sources doesn't
// count. The home page and the series pages mark the posts that were read.
type Progress = Record<string, { read?: boolean }>
const KEY = 'blog.progress', READ_AFTER = 30_000

// Storage can be off or full (private windows): then no post gets marked.
const load = (): Progress => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { return {} }
}
function save(slug: string) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...load(), [slug]: { read: true } })) } catch { /* not marked */ }
}

function markRead() {
  const all = load()
  for (const time of document.querySelectorAll<HTMLElement>('time[data-post]')) {
    if (all[time.dataset.post ?? '']?.read) time.insertAdjacentHTML('afterend', ' · <span class="read-mark">Read</span>')
  }
}

function follow(slug: string, article: HTMLElement) {
  const check = () => {
    if (performance.now() <= READ_AFTER || article.getBoundingClientRect().bottom >= innerHeight) return
    save(slug)
    removeEventListener('scroll', check)
  }
  addEventListener('scroll', check, { passive: true })
  setTimeout(check, READ_AFTER + 1)
}

// Puts a card right under its word, or above it near the bottom of the window. It scrolls along with
// the page. On a phone it's at the bottom of the screen (site.css).
const CARD = 320, GAP = 8
function place(card: HTMLElement, word: HTMLElement) {
  card.removeAttribute('style')
  if (!matchMedia('(min-width: 640px)').matches) return
  const rect = word.getBoundingClientRect()
  // A word broken over two lines starts at the end of the first.
  const left = word.getClientRects()[0]?.left ?? rect.left
  const height = card.offsetHeight
  const below = rect.bottom + GAP + height < innerHeight || rect.top < height + GAP
  card.style.left = `${Math.max(16, Math.min(left, document.documentElement.clientWidth - CARD - 16)) + scrollX}px`
  card.style.top = `${(below ? rect.bottom + GAP : rect.top - GAP - height) + scrollY}px`
}

// A word opens its own card. It stays while the pointer is on the word or the card. A click or tap
// keeps it open until it's dismissed. Opening one closes the other (popover).
let pinned = false, timer = 0
const later = (what: () => void, ms: number) => { clearTimeout(timer); timer = setTimeout(what, ms) }
const leave = (e: PointerEvent) => {
  if (e.pointerType === 'mouse') later(() => { if (!pinned) document.querySelector<HTMLElement>('.glossary-card:popover-open')?.hidePopover() }, 250)
}

function setUpCard(word: HTMLAnchorElement) {
  const card = document.querySelector<HTMLElement>(word.hash)
  if (!card) return
  const open = () => {
    if (!card.matches(':popover-open')) card.showPopover({ source: word } as ShowPopoverOptions)
    place(card, word)
  }
  card.addEventListener('beforetoggle', (e) => { if ((e as ToggleEvent).newState === 'closed') pinned = false })
  card.addEventListener('pointerenter', () => clearTimeout(timer))
  card.addEventListener('pointerleave', leave)
  word.addEventListener('click', (e) => {
    e.preventDefault()
    clearTimeout(timer)
    open()
    pinned = true
    card.focus({ preventScroll: true })
  })
  word.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !pinned) later(open, 150) })
  word.addEventListener('pointerleave', leave)
}

const slug = document.querySelector<HTMLElement>('.post-grid')?.dataset.slug
const article = document.querySelector<HTMLElement>('article.post')
if (slug && article) {
  document.querySelectorAll<HTMLAnchorElement>('.post a[href^="#term-"]').forEach(setUpCard)
  follow(slug, article)
} else markRead()
