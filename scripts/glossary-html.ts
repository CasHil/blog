// The HTML of a post's glossary (scripts/glossary.ts), and the script that remembers what a reader
// has reached. On a wide screen the glossary is a list beside the text. On anything smaller
// scripts/progress.ts turns it into a panel and shows the button that opens it. Without JavaScript
// it's complete: beside the text, or after it.
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import type { Term } from './glossary.ts'
import { esc } from './sources-list.mjs'

export const progressScript = () => `<script type="module">${stripTypeScriptTypes(readFileSync(new URL('./progress.ts', import.meta.url), 'utf8'))}</script>`

// The button for screens without room for the list: under the contents, or in a phone's corner.
export function glossaryBar(terms: Term[]): string {
  if (!terms.length) return ''
  return `<div class="glossary-bar" hidden><button type="button" aria-haspopup="dialog" aria-controls="glossary">Glossary <span class="count"><span data-unlocked>0</span> of ${terms.length}</span></button></div>`
}

// Beside the article on a wide screen: the contents, then the glossary's button.
export function sideColumn(toc: string, terms: Term[]): string {
  const parts = [toc, glossaryBar(terms)].filter(Boolean)
  return parts.length ? `<div class="side">\n${parts.join('\n')}\n</div>` : ''
}

export function glossarySection(terms: Term[]): string {
  if (!terms.length) return ''
  const items = terms.map((t) => `<div id="term-${t.id}" data-term="${t.id}"><dt>${esc(t.term)}</dt><dd>${esc(t.means)}</dd></div>`)
  return `<section class="glossary" id="glossary" aria-labelledby="glossary-title">
<div class="glossary-head"><h2 id="glossary-title">Glossary</h2><button type="button" popovertarget="glossary" popovertargetaction="hide" hidden>Close</button></div>
<dl>
${items.join('\n')}
</dl>
</section>`
}
