// The HTML of a post's glossary (scripts/glossary.ts), and the script that remembers what a reader
// has reached. Without JavaScript the glossary is a plain section after the article, complete.
// With it, scripts/progress.ts turns that section into a panel and shows the bar that opens it.
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import type { Term } from './glossary.ts'
import { esc } from './sources-list.mjs'

export const progressScript = () => `<script type="module">${stripTypeScriptTypes(readFileSync(new URL('./progress.ts', import.meta.url), 'utf8'))}</script>`

// The bar: under the contents on a wide screen, with the words so far. On a phone only its button.
export function glossaryBar(terms: Term[]): string {
  if (!terms.length) return ''
  const words = terms.map((t) => `<li data-term="${t.id}"><a href="#term-${t.id}">${esc(t.term)}</a></li>`)
  return `<div class="glossary-bar" hidden>
<button type="button" popovertarget="glossary">Glossary <span class="count"><span data-unlocked>0</span> of ${terms.length}</span></button>
<ul class="glossary-words" aria-label="Words so far">
${words.join('\n')}
</ul>
</div>`
}

// Beside the article on a wide screen: the contents, then the glossary's bar.
export function sideColumn(toc: string, terms: Term[]): string {
  const parts = [toc, glossaryBar(terms)].filter(Boolean)
  return parts.length ? `<div class="side">\n${parts.join('\n')}\n</div>` : ''
}

export function glossarySection(terms: Term[]): string {
  if (!terms.length) return ''
  const items = terms.map((t) => `<div id="term-${t.id}" data-term="${t.id}"><dt>${esc(t.term)}</dt><dd>${esc(t.means)}</dd></div>`)
  return `<section class="glossary" id="glossary" aria-labelledby="glossary-title">
<div class="glossary-head"><h2 id="glossary-title">Glossary</h2><button type="button" popovertarget="glossary" popovertargetaction="hide" hidden>Close</button></div>
<p class="glossary-left" hidden></p>
<dl>
${items.join('\n')}
</dl>
</section>`
}
