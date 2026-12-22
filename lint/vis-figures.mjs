// Every figure lint/vis-check.mjs plays: each ::: vis block of a post (as the reader sees it, with
// its props and step lines) and each deck visual on a slide (with the slide's clicks and props).
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { VIS, parseVis } from '../scripts/posts.mjs'

// The props a slide passes in Vue syntax: `:at="1"` is an expression, `label="x"` a string and a
// bare `show-act` is true. Kebab-case names become camelCase, as Vue does.
export function slideProps(attrs) {
  const props = {}
  const camel = (n) => n.replace(/-(\w)/g, (_, c) => c.toUpperCase())
  for (const [, bound, name, value] of attrs.matchAll(/(:?)([\w-]+)(?:="([^"]*)")?/g)) {
    if (value === undefined) props[camel(name)] = true
    else props[camel(name)] = bound ? JSON.parse(value) : value
  }
  return props
}

// Merges a slide's frontmatter with the slide body after it: `---\nclicks: 3\n---\n# x` splits
// into ['', 'clicks: 3\n', '\n# x'], so a frontmatter-only part belongs to the part after it.
function joinFrontmatter(md) {
  const parts = md.split(/^---$/m)
  const slides = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    const isFrontmatter = /^\s*(\w+: .*\n?)+\s*$/.test(part) && i + 1 < parts.length
    if (isFrontmatter) { slides.push(`${part}\n${parts[i + 1]}`); i++ } else slides.push(part)
  }
  return slides
}

// The deck visuals in a slides.md: [{ name, steps, props }] in slide order.
export function deckFigures(md, names) {
  const figures = []
  for (const slide of joinFrontmatter(md)) {
    const clicks = Number(slide.match(/^clicks: (\d+)$/m)?.[1] ?? 0)
    for (const [, name, attrs] of slide.matchAll(/<([A-Z]\w*)\b([^>]*?)\/?>/g)) {
      if (names.includes(name)) figures.push({ name, steps: clicks, props: slideProps(attrs) })
    }
  }
  return figures
}

// All figures of all posts under root/posts: [{ slug, name, steps, props, labels, where }].
// `where` is 'post' for a figure in the article (checked at phone and desktop width) or 'deck'
// for one only on a slide (checked at the deck's 980px).
export function allFigures(root) {
  const out = []
  const posts = join(root, 'posts')
  for (const slug of readdirSync(posts)) {
    const dir = join(posts, slug, 'components')
    if (!existsSync(dir)) continue
    const names = readdirSync(dir).filter((f) => f.endsWith('.vue')).map((f) => f.slice(0, -4))
    const post = readFileSync(join(posts, slug, 'post.md'), 'utf8')
    const inPost = [...post.matchAll(VIS)].map(([, name, steps, inner]) => parseVis(name, steps, inner))
    for (const v of inPost) out.push({ slug, name: v.name, steps: v.steps, props: v.props, labels: v.labels, buttons: Boolean(v.buttons), where: 'post' })
    const slides = join(posts, slug, 'slides.md')
    if (!existsSync(slides)) continue
    for (const f of deckFigures(readFileSync(slides, 'utf8'), names)) {
      if (!inPost.some((v) => v.name === f.name)) out.push({ slug, ...f, labels: [], where: 'deck' })
    }
  }
  const key = (f) => JSON.stringify([f.slug, f.name, f.steps, f.props])
  return out.filter((f, i) => out.findIndex((g) => key(g) === key(f)) === i)
}
