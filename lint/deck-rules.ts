// What lint/deck-check.ts fails on, as a plain function of what it read from the deck, so each
// rule is tested in lint/test/deck-rules.test.ts without a browser.
// views: [{ view, states: [{ n, title, icon, nav, buttons, slide, text, texts }], hosts, origin }]
// frame: the first slide as the post's embedded deck shows it.

// Buttons that are for the speaker, not for a reader.
const SPEAKER_TOOLS = /drawing|record|editor|sync|exporter|download|camera/i
const SLIDEV_X = /\b\d+(?:[.,]\d+)?x\b/

interface Rect { left: number, top: number, right: number, bottom: number }
// A slide as the reader sees it: `texts` holds every piece of text with its place.
export interface SlideState {
  n: number, title: string, icon: string | null, nav: Rect | null, buttons: string[]
  slide: Rect | null, text: string, texts: (Rect & { text: string })[]
}
export interface DeckView { view: string, states: SlideState[], hosts: string[], origin: string }
interface Deck { slug: string, title: string | null, views: DeckView[], frame: Pick<SlideState, 'nav'> | null }

const overlaps = (a: Rect, b: Rect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
const outside = (t: Rect, box: Rect) => t.left < box.left - 2 || t.top < box.top - 2 || t.right > box.right + 2 || t.bottom > box.bottom + 2

function pageProblems(first: SlideState, title: string | null, where: string) {
  const problems: string[] = []
  if (/slidev/i.test(first.title)) problems.push(`${where}: the tab title "${first.title}" is Slidev's default: set titleTemplate in scripts/deck-public.ts`)
  else if (title && first.title !== title) problems.push(`${where}: the tab title "${first.title}" isn't the post's title "${title}"`)
  if (!first.icon || /^(https?:)?\/\//.test(first.icon)) problems.push(`${where}: the favicon is ${first.icon?.slice(0, 80) ?? 'missing'}: use the site's own (scripts/deck/favicon.png, inlined)`)
  return problems
}

function slideProblems(s: SlideState, view: string, where: string) {
  const problems: string[] = []
  const at = `${where} slide ${s.n} (${view})`
  const tools = s.buttons.filter((b) => SPEAKER_TOOLS.test(b) || (view === 'phone' && /presenter/i.test(b)))
  if (tools.length) problems.push(`${at}: the nav offers ${tools.join(', ')}, which is for the speaker: hide it in scripts/deck-public.ts`)
  if (s.nav && s.slide && overlaps(s.nav, s.slide)) problems.push(`${at}: Slidev's nav covers the slide: it belongs in the strip under it (DECK_CSS)`)
  const x = s.text.match(SLIDEV_X)
  if (x) problems.push(`${at}: "${x[0]}" uses the letter x: write × (U+00D7), as the rest of the deck does`)
  for (const t of s.texts) if (s.slide && outside(t, s.slide)) problems.push(`${at}: "${t.text}" sticks out of the slide`)
  return problems
}

export function deckProblems({ slug, title, views, frame }: Deck) {
  const where = `/slides/${slug}/`
  const problems: string[] = []
  const first = views[0]?.states[0]
  if (first) problems.push(...pageProblems(first, title, where))
  for (const v of views) {
    const foreign = v.hosts.filter((h) => h !== v.origin)
    if (foreign.length) problems.push(`${where} (${v.view}): loads from ${foreign.join(', ')}: a public deck only loads from this site`)
    for (const s of v.states) problems.push(...slideProblems(s, v.view, where))
  }
  if (frame?.nav) problems.push(`${where} in the post's frame: Slidev's nav shows; the post has its own buttons`)
  return [...new Set(problems)]
}
