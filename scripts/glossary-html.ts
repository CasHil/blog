// The HTML of a post's glossary (scripts/glossary.ts): one hidden card for each word, which
// scripts/glossary-card.ts opens at the word. Also that script itself, for the posts that need it.
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import type { Term } from './glossary.ts'
import { esc } from './sources-list.mjs'

export const cardScript = () => `<script type="module">${stripTypeScriptTypes(readFileSync(new URL('./glossary-card.ts', import.meta.url), 'utf8'))}</script>`

export const glossaryCards = (terms: Term[]) => terms.map((t) =>
  `<div class="glossary-card" id="term-${t.id}" popover role="dialog" aria-label="${esc(t.term)}" tabindex="-1"><dl><dt>${esc(t.term)}</dt><dd>${esc(t.means)}</dd></dl></div>`).join('\n')
