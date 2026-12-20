import { CITE } from './posts.mjs'

// HTML helpers, and the HTML for a post's sources list and the links under its title. Kept out of site.mjs so the
// tests can call it (site.mjs builds the whole site when imported).
export const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// A value as JSON inside an HTML attribute.
export const attr = (o) => esc(JSON.stringify(o))

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function longDate(d) {
  const [y, m, day] = String(d).split('-')
  if (!m) return y
  return day ? `${Number(day)} ${MONTHS[m - 1]} ${y}` : `${MONTHS[m - 1]} ${y}`
}

// `code` in a note, as in Markdown, so a command shows in the code face and not with its backticks.
export const inlineCode = (html) => html.replace(/`([^`]+)`/g, '<code>$1</code>')

// A title is the author's own words, in a <cite>: the voice rules (prose.mjs) leave it as written.
const link = (s) => `<cite>${s.url ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}</cite>`

// One numbered source. The arrows back to each citation stay together on one line (.backs), so
// a source cited three times doesn't wrap one lone arrow onto the next line.
export function sourceItem(post, k, uses, n) {
  const s = post.sources[k]
  const when = s.where ?? (s.published ? longDate(s.published) : '')
  const head = `${esc(s.author)}, ${link(s)}.${when ? ` ${esc(when)}.` : ''}`
  const extra = []
  if (s.via) {
    const v = post.sources[s.via]
    extra.push(`Quoted via ${esc(v.author)}, ${link(v)}.`)
  }
  if (s.note) extra.push(inlineCode(esc(s.note)))
  if (s.accessed) extra.push(`Checked ${longDate(s.accessed)}.`)
  const count = uses.get(k) ?? 0
  const back = count ? ` <span class="backs">${Array.from({ length: count }, (_, i) => `<a class="back" href="#cite-${k}-${i + 1}" aria-label="Back to citation ${i + 1}">↩</a>`).join('')}</span>` : ''
  return `<li id="src-${k}"><span class="src-n">${n}</span><div><p>${head}${back}</p>${extra.length ? `<p class="src-extra">${extra.join(' ')}</p>` : ''}</div></li>`
}

// The sources in the order the text first cites them, so number 7 in the text is the seventh
// line here. A source only reached through another's "via" shows up in that source's line.
export function sourcesSection(post, order, uses) {
  return `<section class="sources" id="sources">
<h2>Sources</h2>
<ol class="src-list">
${order.map((k, i) => sourceItem(post, k, uses, i + 1)).join('\n')}
</ol>
</section>`
}

// The line under a post's title: its AI label, then plain links to the slides and the sources.
export function postLinks(post, sourceCount, badge) {
  const slides = post.deck ? `<a href="/slides/${post.slug}/">Slides</a>` : ''
  return `<p class="post-links">${badge}${slides}<a href="#sources">${sourceCount} sources</a></p>`
}

// The topics of the reading list, each a link to its group with the number of items inside the
// link, so the count can't wrap away from its name and the whole line is one 44px target.
export function topicIndex(groups, labels) {
  return `<nav class="src-index rl-index" aria-label="Topics">${groups.map((g) => `<a href="#${g.c}">${esc(labels[g.c])}<span class="count">${g.items.length}</span></a>`).join('')}</nav>`
}

// Replace [@a; @b] with numbered links to the sources list, numbered by first use. The spaces
// before a citation go, so it stays on the line of the word it backs (" [5]." could wrap alone).
export function cite(post, text) {
  const order = []
  const uses = new Map()
  const body = text.replace(new RegExp(`[ \\t]*${CITE.source}`, 'g'), (_, group) => {
    const keys = group.split(';').map((k) => k.trim().replace('@', ''))
    const links = keys.map((k) => {
      if (!order.includes(k)) order.push(k)
      const n = order.indexOf(k) + 1
      const use = (uses.get(k) ?? 0) + 1
      uses.set(k, use)
      const s = post.sources[k]
      return `<a href="#src-${k}" id="cite-${k}-${use}" title="${esc(`${s.author}, ${s.title}`)}">${n}</a>`
    })
    return `<sup class="cite">[${links.join(', ')}]</sup>`
  })
  return { body, order, uses }
}

// A reading-list item. Its title is the author's, in a <cite> (prose.mjs leaves it as written).
export function readingRow(r) {
  const meta = [esc(r.author), r.published ? longDate(r.published) : ''].filter(Boolean).join(', ')
  // The category heading does the grouping, so the tags stay in the YAML and off the page.
  return `<li><a href="${esc(r.url)}" rel="noopener"><cite class="name">${esc(r.title)}</cite><span class="when">${meta}</span>${r.note ? `<span class="sub">${esc(r.note)}</span>` : ''}</a></li>`
}
