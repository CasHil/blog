import { CITE, type Post, type ReadingItem, type Source } from './posts.ts'

// HTML helpers, and the HTML for a post's sources list and the links under its title. Kept out of site.ts so the
// tests can call it (site.ts builds the whole site when imported).
export const esc = (s: unknown) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// A value as JSON inside an HTML attribute.
export const attr = (o: unknown) => esc(JSON.stringify(o))

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function longDate(d: string | number) {
  const [y, m, day] = String(d).split('-')
  if (!m) return y
  return day ? `${Number(day)} ${MONTHS[Number(m) - 1]} ${y}` : `${MONTHS[Number(m) - 1]} ${y}`
}

const time = (d: string) => `<time datetime="${d}">${longDate(d)}</time>`

export const lastChange = (p: Pick<Post, 'date' | 'updated'>) => p.updated || p.date

export const postDates = (p: Pick<Post, 'date' | 'updated'>) => p.updated ? `${time(p.date)}, updated ${time(p.updated)}` : time(p.date)

// `code` in a note, as in Markdown, so a command shows in the code face and not with its backticks.
export const inlineCode = (html: string) => html.replace(/`([^`]+)`/g, '<code>$1</code>')

// A title is the author's own words, in a <cite>: the voice rules (prose.ts) leave it as written.
const link = (s: Source) => `<cite>${s.url ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}</cite>`

type Sourced = Pick<Post, 'sources'>

// One numbered source. A page without a date of its own, such as a README, says when it was
// checked, because it can change; the sources.yaml has that date for every source.
export function sourceItem(post: Sourced, k: string, n: number) {
  const s = post.sources[k]
  const when = s.where ?? (s.published ? longDate(s.published) : '')
  const head = `${esc(s.author)}, ${link(s)}.${when ? ` ${esc(when)}.` : ''}`
  const extra: string[] = []
  if (s.via) {
    const v = post.sources[s.via]
    extra.push(`Quoted via ${esc(v.author)}, ${link(v)}.`)
  }
  if (s.note) extra.push(inlineCode(esc(s.note)))
  if (s.accessed && !when) extra.push(`Checked ${longDate(s.accessed)}.`)
  return `<li id="src-${k}"><span class="src-n">${n}</span><div><p>${head}</p>${extra.length ? `<p class="src-extra">${extra.join(' ')}</p>` : ''}</div></li>`
}

// The sources in the order the text first cites them, so number 7 in the text is the seventh
// line here. A source only reached through another's "via" shows up in that source's line.
export function sourcesSection(post: Sourced, order: string[]) {
  return `<section class="sources" id="sources">
<h2>Sources</h2>
<ol class="src-list">
${order.map((k, i) => sourceItem(post, k, i + 1)).join('\n')}
</ol>
</section>`
}

// The line under a post's title: its AI label, then plain links to the slides and the sources.
export function postLinks(post: Pick<Post, 'slug' | 'deck'>, sourceCount: number, badge: string) {
  const slides = post.deck ? `<a href="/slides/${post.slug}/">Slides</a>` : ''
  return `<p class="post-links">${badge}${slides}<a href="#sources">${sourceCount} sources</a></p>`
}

// Replace [@a; @b] with numbered links to the sources list, numbered by first use. The spaces
// before a citation go, so it stays on the line of the word it backs (" [5]." could wrap alone).
export function cite(post: Sourced, text: string) {
  const order: string[] = []
  const body = text.replace(new RegExp(`[ \\t]*${CITE.source}`, 'g'), (_, group: string) => {
    const keys = group.split(';').map((k) => k.trim().replace('@', ''))
    const links = keys.map((k) => {
      if (!order.includes(k)) order.push(k)
      const n = order.indexOf(k) + 1
      const s = post.sources[k]
      return `<a href="#src-${k}" title="${esc(`${s.author}, ${s.title}`)}">${n}</a>`
    })
    return `<sup class="cite">[${links.join(', ')}]</sup>`
  })
  return { body, order }
}

// A reading-list item. Its title is the author's, in a <cite> (prose.ts leaves it as written).
export function readingRow(r: Pick<ReadingItem, 'author' | 'published' | 'url' | 'title' | 'note'>) {
  const meta = [esc(r.author), r.published ? longDate(r.published) : ''].filter(Boolean).join(', ')
  // The category heading does the grouping, so the tags stay in the YAML and off the page.
  return `<li><a href="${esc(r.url)}" rel="noopener"><cite class="name">${esc(r.title)}</cite><span class="when">${meta}</span>${r.note ? `<span class="sub">${esc(r.note)}</span>` : ''}</a></li>`
}
