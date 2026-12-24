// Read posts, their sources and the reading list; check the source rules.
// Used by check.ts (the rules only) and site.ts (the rules, then the pages).
//
// A post is a folder posts/<slug>/ with:
//   post.md       frontmatter (title, summary, date, draft, series, ai, tags, figure) and the article in Markdown.
//                 series is optional and must be a key of "series" in site.json.
//                 ai is required: how much AI was involved, one of the 0rwx.com levels
//                 in site.json "ai.levels" (0 hand made, R AI inspired, W AI collaboration, X AI made).
//                 Cite with [@key] or [@a; @b]; keys are in sources.yaml.
//   sources.yaml  key -> { author, title, category, url | where, published, accessed, via, note, weak }
//                 category is a key of categories.sources in site.json. weak: true marks a source that
//                 isn't the primary one or wasn't checked against it (a paraphrase, someone else's
//                 write-up, an automatic transcript): it may not be the only source of a number.
//   glossary.yaml optional: the post's own words, <id> -> { term, means } (scripts/glossary.ts).
//   slides.md     optional Slidev deck (theme ../../../slidev-brand/theme), with components/.
//
// A post can show a deck visual (a .vue in its components/) as an interactive figure:
//   ::: vis Decoherence 3          component name, then the number of steps (its slide's clicks)
//   props: {"stop": 1}             optional: the props the slide passes, as JSON
//   buttons: why stepping helps    optional: the step lines under the figure, each plays its step when
//                                  tapped. Only when the reader learns from each step on its own. Without it the figure plays once by itself.
//   step: One model.               with buttons: one line per step, shown under the figure
//   numbers: 1.56                  optional: values the figure shows that aren't in its props or component
//   caption: What it shows. [@maevyn]
//   :::
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load } from 'js-yaml'
import { glossaryErrors, type Entries } from './glossary.ts'
import { BOOK_ICONS } from './icons.ts'
import { slideText, smartText, wordProblems } from './prose.ts'
import { checkSlides } from './slide-claims.ts'
import { figureValues, mixedSpeeds, underivable } from './vis-numbers.ts'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const THEME = join(root, 'slidev-brand', 'theme')
export const LINT = join(root, 'lint')
export const uncommitted = (dir = root) => spawnSync('git', ['status', '--porcelain'], { cwd: dir, encoding: 'utf8' }).stdout.trim()

// site.json.
export interface SiteConfig {
  title: string, domain: string, author: string, portfolio: string
  hero: { title: string, lead: string }
  licence: { name: string, url: string }
  series: Record<string, { title: string, description: string }>
  ai: { about: string, levels: Record<string, { label: string, means: string }> }
  contact: { label: string, url: string }
  categories: { sources: Record<string, string>, reading: Record<string, string> }
  cloudflare: { project: string }
}

// The YAML files are written by hand, so any field can be missing: checkPost and
// checkReadingList say which.
export interface Source {
  author?: string, title?: string, category?: string, url?: string, where?: string
  published?: string, accessed?: string, via?: string, note?: string, weak?: unknown
}
export interface ReadingItem {
  title?: string, author?: string, category?: string, url?: string, published?: string, added?: string, tags?: string[], note?: string
}
export interface Book {
  title?: string, author?: string, year?: number, url?: string, icon?: string, large?: boolean, note?: string
}
interface Frontmatter {
  title?: string, summary?: string, date?: unknown, updated?: unknown, draft?: unknown, series?: string, ai?: string | number, tags?: string[], figure?: string, read?: string
}
export interface Post {
  slug: string, map: string, body: string, offset: number
  title: string, summary: string, date: string, updated?: string, ai: string | null, series: string | null, read?: string
  draft?: boolean, deck?: boolean, tags?: string[], figure?: string
  sources: Record<string, Source>, glossary?: Entries
}
export interface Vis {
  name: string, steps: number, props: Record<string, unknown>, labels: string[], caption: string, numbers: number[], buttons: string
}

export const CITE = /\[@([\w-]+(?:\s*;\s*@[\w-]+)*)\]/g
export const VIS = /^::: vis (\w+)(?: (\d+))?\n([\s\S]*?)^:::$/gm

// What is wrong with a parsed ::: vis block. A figure has no buttons unless it says what stepping
// adds (Casper, 22 December 2026). Without them it plays by itself, so a step line would never be
// seen: what it shows belongs in the caption.
export function visErrors(vis: Omit<Vis, 'numbers'>) {
  const errors: string[] = []
  if (!vis.caption) errors.push(`figure ${vis.name} needs a caption`)
  if (!vis.buttons && vis.labels.length) errors.push(`figure ${vis.name} plays by itself, so it shows no step line: say it in the caption and remove the step: lines, or add buttons: with what the reader learns from stepping`)
  if (vis.buttons && (vis.steps < 2 || !vis.labels.length)) errors.push(`figure ${vis.name} has buttons, so it needs at least two steps and a step line for each`)
  else if (vis.buttons && vis.labels.length !== vis.steps) errors.push(`figure ${vis.name} has ${vis.steps} steps but ${vis.labels.length} step lines`)
  return errors
}

// The fields of a ::: vis block: { name, steps, props, labels, caption, numbers, buttons }.
export function parseVis(name: string, steps: string | undefined, inner: string) {
  const vis: Vis = { name, steps: Number(steps ?? 0), props: {}, labels: [], caption: '', numbers: [], buttons: '' }
  for (const line of inner.split('\n')) {
    const m = line.match(/^(props|step|caption|numbers|buttons):\s*(.*)/)
    if (!m) continue
    if (m[1] === 'props') vis.props = JSON.parse(m[2])
    else if (m[1] === 'step') vis.labels.push(smartText(m[2]))
    else if (m[1] === 'buttons') vis.buttons = m[2]
    else if (m[1] === 'numbers') vis.numbers = m[2].split(/[,\s]+/).map(Number)
    else vis.caption = m[2]
  }
  return vis
}
const keysIn = (group: string) => group.split(';').map((k) => k.trim().replace(/^@/, ''))

function splitFrontmatter(text: string, file: string) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) throw new Error(`${file}: no frontmatter`)
  return { meta: (load(m[1]) ?? {}) as Frontmatter, body: m[2], offset: m[1].split('\n').length + 2 }
}

export const readIfThere = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8') : '')

const readYaml = (file: string) => load(readIfThere(file)) ?? {}

const isoDate = (d: unknown) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d ?? ''))

export function readPosts(): Post[] {
  const dir = join(root, 'posts')
  return readdirSync(dir)
    .filter((slug) => statSync(join(dir, slug)).isDirectory() && existsSync(join(dir, slug, 'post.md')))
    .map((slug) => {
      const map = join(dir, slug)
      const file = join(map, 'post.md')
      const { meta, body, offset } = splitFrontmatter(readFileSync(file, 'utf8'), file)
      const sources = readYaml(join(map, 'sources.yaml')) as Post['sources']
      for (const s of Object.values(sources)) for (const k of ['published', 'accessed'] as const) if (s?.[k] != null) s[k] = isoDate(s[k])
      return {
        slug, map, body, offset, sources,
        glossary: readYaml(join(map, 'glossary.yaml')) as Entries,
        title: meta.title ?? '', summary: meta.summary ?? '', date: isoDate(meta.date),
        updated: isoDate(meta.updated),
        draft: meta.draft === true, series: meta.series ?? null, tags: meta.tags ?? [],
        figure: meta.figure, read: meta.read,
        ai: meta.ai == null ? null : String(meta.ai).toUpperCase(),
        deck: existsSync(join(map, 'slides.md')),
      }
    })
    .toSorted((a, b) => b.date.localeCompare(a.date))
}

// Figures that show a post's key idea on the home page (`figure:` in the frontmatter). Every
// published post has one (Casper, 22 December 2026).
export const HOME_FIGURES = ['gate', 'race', 'maze', 'pay', 'order']

export function readReadingList() {
  const list = (load(readFileSync(join(root, 'reading-list.yaml'), 'utf8')) ?? []) as ReadingItem[]
  for (const r of list) for (const k of ['published', 'added'] as const) if (r[k] != null) r[k] = isoDate(r[k])
  return list
}

export const readBooks = () => (load(readFileSync(join(root, 'books.yaml'), 'utf8')) ?? []) as Book[]

// Blocks of Markdown separated by blank lines, outside code fences, with their first line number.
function blocks(body: string) {
  const out: { line: number, text: string }[] = []
  let cur: { line: number, text: string } | null = null
  let fence = false
  body.split('\n').forEach((line, i) => {
    if (/^\s*```/.test(line)) fence = !fence
    if (fence || /^\s*```/.test(line)) { cur = null; return }
    if (!line.trim()) { cur = null; return }
    if (!cur) { cur = { line: i + 1, text: '' }; out.push(cur) }
    cur.text += `${line}\n`
  })
  return out
}

// The claim rule: a paragraph or list that states a number or quotes someone must cite a
// source. A block that starts with <!-- own --> is the author's own example or experience.
const NEEDS_SOURCE = /\d|“|”|"/
const FIGURE_LINES = /^(::: vis|props:) .*/gm

// The weak-source rule: the text before each citation is the claim that citation backs. A
// claim with a number must cite at least one source that isn't weak.
export function weakClaims(text: string, sources: Post['sources']) {
  const out: { claim: string, keys: string[] }[] = []
  let from = 0
  for (const m of text.matchAll(CITE)) {
    const claim = text.slice(from, m.index).replace(/^\s*\d+\.\s/gm, '')
    from = m.index + m[0].length
    const keys = keysIn(m[1])
    if (/\d/.test(claim) && keys.every((k) => sources[k]?.weak === true)) out.push({ claim: claim.trim(), keys })
  }
  return out
}

const config: SiteConfig = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'))

const MOVING_LINK = /^https:\/\/github\.com\/CasHil\/[^/]+\/(blob|tree)\/(main|master)(\/|$)/i

const FULL_DATE = /^\d{4}-\d{2}-\d{2}$/

export function dateErrors({ date, updated, sources }: Pick<Post, 'date' | 'updated' | 'sources'>) {
  if (!FULL_DATE.test(date)) return ['date must be YYYY-MM-DD']
  if (updated && (!FULL_DATE.test(updated) || updated <= date)) return ['updated must be YYYY-MM-DD, later than date']
  const newest = updated || date
  return Object.entries(sources)
    .map(([key, source]) => ({ key, published: source?.published ?? '' }))
    .filter(({ published }) => FULL_DATE.test(published) && published > newest)
    .map(({ key, published }) => `[@${key}] was published on ${published}, after this post (${newest}). Set updated: to the day the post last changed`)
}

export function checkPost(post: Post) {
  const errors: string[] = []
  const where = (line?: number) => `posts/${post.slug}/post.md${line ? `:${line + post.offset}` : ''}`
  if (post.series && !config.series?.[post.series]) errors.push(`${where()}: series ${post.series} is not in site.json`)
  for (const k of ['title', 'summary', 'date'] as const) if (!post[k]) errors.push(`${where()}: frontmatter needs ${k}`)
  if (!post.figure && !post.draft) errors.push(`${where()}: a published post needs figure: an animation of its key idea for the home page. Draw one (scripts/home.ts), add it to HOME_FIGURES in scripts/posts.ts and name it here`)
  if (post.figure && !HOME_FIGURES.includes(post.figure)) errors.push(`${where()}: figure must be a home page figure (HOME_FIGURES in scripts/posts.ts, drawn by scripts/home.ts)`)
  const levels = Object.keys(config.ai?.levels ?? {})
  if (!levels.includes(post.ai ?? '')) errors.push(`${where()}: frontmatter needs ai, one of ${levels.join(', ')} (see site.json ai.levels)`)
  errors.push(...dateErrors(post).map((error) => `${where()}: ${error}`))

  const used = new Set<string>()
  for (const b of blocks(post.body)) {
    const text = b.text.replace(/`[^`]*`/g, '')
    const cites = [...text.matchAll(CITE)].flatMap((m) => keysIn(m[1]))
    cites.forEach((k) => used.add(k))
    for (const k of cites) if (!post.sources[k]) errors.push(`${where(b.line)}: unknown source [@${k}]`)
    if (text.startsWith('#')) continue
    if (/^(<!-- own -->\n)?::: vis/.test(text)) {
      const [, name, steps, inner] = [...text.matchAll(VIS)][0] ?? []
      if (!name) { errors.push(`${where(b.line)}: a ::: vis block needs a name and a closing ::: line`); continue }
      if (!existsSync(join(post.map, 'components', `${name}.vue`))) errors.push(`${where(b.line)}: no components/${name}.vue`)
      try {
        const vis = parseVis(name, steps, inner)
        for (const e of visErrors(vis)) errors.push(`${where(b.line)}: ${e}`)
        errors.push(...underivable(vis, figureValues(vis, join(post.map, 'components', `${name}.vue`)))
          .map((n) => `${where(b.line)}: figure ${name} says ${n}, which the figure doesn't show: use a value from its props or its component, or list it in a numbers: line`))
      } catch { errors.push(`${where(b.line)}: figure ${name}: props is not valid JSON`) }
    }
    for (const speed of mixedSpeeds(text, post.body)) errors.push(`${where(b.line)}: "${speed}": this post gives speeds as time relative to the original (0.64× C's time), so give this one that way too`)
    if (text.startsWith('<!-- own -->')) continue
    const bare = text.replace(CITE, '').replace(/^\s*\d+\.\s/gm, '').replace(/^(::: vis .*|props: .*)$/gm, '')
    for (const w of weakClaims(text.replace(FIGURE_LINES, ''), post.sources)) {
      errors.push(`${where(b.line)}: a number rests only on weak sources (${w.keys.map((k) => `[@${k}]`).join(', ')}): cite the primary source, or cut the number: "…${w.claim.slice(-70)}"`)
    }
    if (!cites.length && NEEDS_SOURCE.test(bare)) {
      errors.push(`${where(b.line)}: states a number or a quote without a source: "${text.trim().slice(0, 70)}…"`)
    }
  }

  if (post.deck) errors.push(...checkSlides(post))
  errors.push(...glossaryErrors(post))

  for (const [k, s] of Object.entries(post.sources)) {
    const at = `posts/${post.slug}/sources.yaml: ${k}`
    if (!used.has(k) && !Object.values(post.sources).some((o) => o?.via === k)) errors.push(`${at}: never cited`)
    if (!s?.author || !s?.title) errors.push(`${at}: needs author and title`)
    if (!s?.url && !s?.where) errors.push(`${at}: needs url or where`)
    if (!config.categories?.sources?.[s?.category ?? '']) errors.push(`${at}: category must be one of ${Object.keys(config.categories?.sources ?? {}).join(', ')}`)
    if (s?.url && !String(s.url).startsWith('https://')) errors.push(`${at}: url must start with https://`)
    if (MOVING_LINK.test(s?.url ?? '')) errors.push(`${at}: url must point at a commit or a tag, not at main: the file can move, and then the source is gone (press y on GitHub for the link)`)
    if (s?.url && !s?.accessed) errors.push(`${at}: needs accessed (the date the claim was checked)`)
    if (s?.weak != null && typeof s.weak !== 'boolean') errors.push(`${at}: weak must be true or false`)
    if (s?.via && !post.sources[s.via]) errors.push(`${at}: via ${s.via} is not a source of this post`)
    for (const p of s?.note ? wordProblems(slideText(s.note)) : []) errors.push(`${at}: note: ${p}`)
  }
  for (const p of wordProblems(slideText(readIfThere(join(post.map, 'slides.md'))))) errors.push(`posts/${post.slug}/slides.md: ${p}`)
  return errors
}

export function checkReadingList(list: (ReadingItem | null)[]) {
  const errors: string[] = []
  list.forEach((r, i) => {
    const at = `reading-list.yaml item ${i + 1}${r?.title ? ` (${r.title})` : ''}`
    for (const k of ['title', 'author', 'url', 'added'] as const) if (!r?.[k]) errors.push(`${at}: needs ${k}`)
    if (r?.url && !String(r.url).startsWith('https://')) errors.push(`${at}: url must start with https://`)
    if (!config.categories?.reading?.[r?.category ?? '']) errors.push(`${at}: category must be one of ${Object.keys(config.categories?.reading ?? {}).join(', ')}`)
  })
  return errors
}

function bookProblems(b: Partial<Book>) {
  return [
    ...(['title', 'author', 'year', 'url', 'note'] as const).filter((k) => !b[k]).map((k) => `needs ${k}`),
    ...(b.url && !b.url.startsWith('https://') ? ['url must start with https://'] : []),
    ...(BOOK_ICONS[String(b.icon)] ? [] : [`icon must be one of ${Object.keys(BOOK_ICONS).join(', ')}`]),
  ]
}
export const checkBooks = (books: (Book | null)[]) => books.flatMap((b, i) =>
  bookProblems(b ?? {}).map((p) => `books.yaml item ${i + 1}${b?.title ? ` (${b.title})` : ''}: ${p}`))

export function checkAll() {
  const posts = readPosts()
  const list = readReadingList()
  const books = readBooks()
  return { posts, list, books, errors: [...posts.flatMap(checkPost), ...checkReadingList(list), ...checkBooks(books)] }
}
