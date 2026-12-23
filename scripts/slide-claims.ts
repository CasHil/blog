// The slide rule: every number and quote a deck shows is also in the post, where the source
// rules make it cite its source. A slide that only illustrates (made-up counts, example code)
// says so in its frontmatter with `illustration: <why>`, and its claims are skipped.
//
// What a slide shows: its Markdown without speaker notes and code blocks, the `by:` of a quote
// layout, the text props of the components it uses (a Stat's value and suffix too), and for a
// component from the post's components/ folder its template text and string literals.
// A claim is a percentage, a multiple (25x, 25×), an amount of money, a count with a unit
// (420 lines) or a quote of at least three words.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface Slide { meta: Record<string, string>, body: string }
// How the post must say a claim (find), or the parts of a quote it must all contain.
type Claim = { text: string, find: RegExp, parts?: undefined } | { text: string, parts: string[], find?: undefined }

const PERCENT = /(\d+(?:\.\d+)?)\s?%/g
const MULTIPLE = /(\d+(?:\.\d+)?)\s?[x×](?![\w])/g
const MONEY = /[$€£]\s?\d+(?:[,.]\d+)*/g
const COUNT = /(?<![\w.,$€£])(\d[\d,]*(?:\.\d+)?)[ \u00a0]+([a-z]{2,})/g
const QUOTE = /“([^”\n]+)”/g
const FUNCTION_WORDS = /^(?:are|is|was|were|of|and|or|to|the|a|in|on|at|for|by|with)$/

const isMeta = (p: string) => p.trim().split('\n').every((l) => /^[\w-]+:/.test(l) || /^\s/.test(l))

// Slidev's slides: [{ meta, body }], the headmatter belongs to the first slide.
export function splitSlides(md: string) {
  const parts = md.replace(/\r\n/g, '\n').split(/^---$/m)
  const out: Slide[] = []
  for (let i = 1; i < parts.length; i++) {
    if (isMeta(parts[i]) && i + 1 < parts.length) {
      out.push({ meta: parseMeta(parts[i]), body: parts[i + 1] })
      i++
    } else out.push({ meta: {}, body: parts[i] })
  }
  return out
}

function parseMeta(text: string) {
  const meta: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const m = line.match(/^([\w-]+):\s*(.*)/)
    if (m) meta[m[1]] = m[2]
  }
  return meta
}

const attrs = (tag: string): Record<string, string> => Object.fromEntries([...tag.matchAll(/(:?[\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]))

// The text a component's file puts on screen: template text, static attributes and script strings.
export function componentText(vue: string) {
  const template = vue.match(/<template>([\s\S]*)<\/template>/)?.[1] ?? ''
  const script = String(vue.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1])
  const shown = template.replace(/\{\{[\s\S]*?\}\}/g, ' ')
  const statics = [...shown.matchAll(/<\w[^>]*>/g)].flatMap((m) => Object.entries(attrs(m[0])))
    .filter(([k]) => !k.startsWith(':') && !/^(class|style|key|ref|d|viewBox|href|src|x|y|cx|cy|r|width|height|points|transform)$/.test(k))
    .map(([, v]) => v)
  const strings = [...script.matchAll(/'([^'\n]*)'|`([^`$\n]*)`/g)].map((m) => m[1] ?? m[2])
  return [shown.replace(/<[^>]+>/g, ' '), ...statics, ...strings].join('\n')
}

// Everything one slide shows, as plain text.
export function slideText(slide: Slide, componentsDir: string) {
  const body = slide.body.replace(/<!--[\s\S]*?-->/g, '')
  const shown = [slide.meta.by ?? '']
  for (const m of body.matchAll(/<([A-Z]\w*)\b[^>]*>/g)) {
    const a = attrs(m[0])
    if (a[':value'] && a.suffix) shown.push(`${a[':value']}${a.suffix}`)
    shown.push(...Object.entries(a).filter(([k]) => !k.startsWith(':') && k !== 'suffix' && k !== 'class').map(([, v]) => v))
    const file = join(componentsDir, `${m[1]}.vue`)
    if (existsSync(file)) shown.push(componentText(readFileSync(file, 'utf8')))
  }
  shown.push(body.replace(/<[^>]+>/g, ' '))
  return shown.join('\n')
}

const norm = (s: string) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ')
  .replace(/[.,!?:;'"]+$/, '').trim()

const multiples = (text: string) => [...text.matchAll(MULTIPLE)].filter((m) => Number(m[1]) !== 1).map((m) => {
  const n = Number(m[1])
  const percent = Math.round((n - 1) * 100)
  return { text: m[0], find: new RegExp(`(?<![\\d.])(?:${m[1].replace('.', '\\.')}(?:\\s?[x×](?!\\w)| times)|${percent}\\s?%)`) }
})

const counts = (text: string) => [...text.matchAll(COUNT)].filter((m) => !FUNCTION_WORDS.test(m[2]))
  .map((m) => ({ text: m[0], find: new RegExp(`(?<![\\d.,])${m[1].replace(/[.,]/g, '\\$&')}(?![\\d%×]|\\s?x\\b)`) }))

const quotes = (text: string) => [...text.matchAll(QUOTE)].filter((m) => m[1].trim().split(/\s+/).length >= 4)
  .map((m) => ({ text: m[0], parts: m[1].split('…').map(norm).filter(Boolean) }))

// The claims in a piece of slide text: { text, find } where find is how the post must say it,
// or { text, parts } for a quote, whose parts the post must all contain.
export function claimsIn(text: string): Claim[] {
  return [
    ...[...text.matchAll(PERCENT)].map((m) => ({ text: m[0], find: new RegExp(`(?<![\\d.])${m[1].replace('.', '\\.')}\\s?%`) })),
    ...multiples(text),
    ...[...text.matchAll(MONEY)].map((m) => ({ text: m[0], find: new RegExp(m[0].replace(/[$.]/g, '\\$&')) })),
    ...counts(text),
    ...quotes(text),
  ]
}

// Errors for the claims a post's deck shows that its post.md doesn't make.
export function checkSlides(post: { slug: string, map: string, body: string }, md = readFileSync(join(post.map, 'slides.md'), 'utf8')) {
  const prose = post.body
  const flat = norm(prose)
  const errors: string[] = []
  splitSlides(md).forEach((slide, i) => {
    if (slide.meta.illustration) return
    for (const c of claimsIn(slideText(slide, join(post.map, 'components')))) {
      const found = c.parts ? c.parts.every((p) => flat.includes(p)) : c.find.test(prose)
      if (!found) errors.push(`posts/${post.slug}/slides.md: slide ${i + 1} shows ${c.text.replace(/\s+/g, ' ')}, which post.md doesn't say: add it to the post with its source, cut it from the slide, or mark a made-up example with "illustration: <why>" in the slide's frontmatter`)
    }
  })
  return errors
}
