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

const link = (s) => (s.url ? `<a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>` : `<cite>${esc(s.title)}</cite>`)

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
  if (s.note) extra.push(esc(s.note))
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
