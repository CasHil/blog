// Typography and voice on every page. smartQuotes curls the quotes and apostrophes in the text
// of a built page (never inside code, scripts or attributes); pageProblems lists what a built
// page may not show, and the site build stops on any of them. Kept out of site.mjs so the tests
// can call it.

// Elements whose text is left exactly as written.
const VERBATIM = new Set(['script', 'style', 'pre', 'code', 'textarea'])
// Tags that end a run of text, so a quote after them opens.
const BLOCK = /^(p|li|ol|ul|h[1-6]|div|blockquote|figure|figcaption|br|section|article|header|footer|nav|main|title|button|td|th|body|hr)$/
const OPENS_AFTER = /[\s([{“‘/]$/

// A quote opens at the start of a run or after a space or bracket, and closes anywhere else, so
// an apostrophe inside or after a word ("it's", "dogs'") is a closing one, as it should be.
const curl = (q: string, before: string) => {
  const opening = before === '' || OPENS_AFTER.test(before)
  if (q === '"') return opening ? '“' : '”'
  return opening ? '‘' : '’'
}

// Curly quotes for one run of text; `before` is the character just before it on the page.
export function smartText(text: string, before = '') {
  const plain = text.replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  return plain.replace(/["']/g, (q, i: number) => curl(q, i ? plain[i - 1] : before))
}

// The quotes in an HTML page, text only: tags, attributes and the VERBATIM elements stay as
// they are. A quote right after a tag looks at the text before that tag, so “<em>x</em>” pairs.
export function smartQuotes(html: string) {
  let verbatim = ''
  let before = ''
  return html.split(/(<[^>]*>)/).map((part) => {
    const tag = part.match(/^<(\/?)([a-z][a-z0-9-]*)/i)
    if (tag) {
      const name = tag[2].toLowerCase()
      if (!verbatim && !tag[1] && VERBATIM.has(name)) verbatim = name
      else if (verbatim === name && tag[1]) [verbatim, before] = ['', name]
      if (BLOCK.test(name)) before = ''
      return part
    }
    if (verbatim || !part) return part
    const out = smartText(part, before)
    before = out.slice(-1)
    return out
  }).join('')
}

// Words the posts may not use outside a quote, and names with one right spelling.
export const FILLER = /\b(very|just|really|probably|maybe|basically|actually|I think)\b/i
// A line this blog no longer uses, in any form: say what goes wrong instead.
export const RETIRED = /\blooks? right\b[^.]{0,30}\bthan\b/i
export const NAMES: Record<string, string> = { unix: 'Unix', unicode: 'Unicode', github: 'GitHub', javascript: 'JavaScript', typescript: 'TypeScript', 'rust-anything': 'Rust Anything' }

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' }

const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENTITIES[e])

// The step lines of the figures, which the page script shows under each figure.
const stepLines = (html: string): string[] => [...html.matchAll(/ data-labels="([^"]*)"/g)].flatMap((m) => JSON.parse(decode(m[1])))

// What a reader sees in the body, without code, scripts, drawings and other people's titles
// (<cite>), which keep their own spelling and punctuation.
export function visibleText(html: string) {
  const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html
  return [...stepLines(body), body
    .replace(/<(script|style|pre|code|svg|noscript|cite)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ''),
  ].map(decode).join('\n')
}

const around = (text: string, i: number) => text.slice(Math.max(0, i - 30), i + 30).replace(/\s+/g, ' ').trim()
// Every match of re in scan (text with parts blanked out, same length), shown in text.
const each = (text: string, re: RegExp, say: (match: string) => string, scan = text) => [...scan.matchAll(re)].map((m) => `${say(m[0])}: "…${around(text, m.index)}…"`)

// The voice rules (Casper's voice.md): no semicolons, no filler or unsure words outside a quote,
// and names spelled the one right way. For text as written (Markdown, YAML), where the quotes
// are still straight.
export function wordProblems(text: string) {
  const own = text.replace(/“[^”]*”|"[^"]*"/g, (q) => q.replace(/./g, '\0'))
  const names = new RegExp(`(?<![\\w.-])(${Object.keys(NAMES).join('|')})(?![\\w-]|\\.\\w)`, 'g')
  return [
    ...each(text, /;/g, () => 'semicolon: use a full stop, a comma or a colon', own),
    ...each(text, new RegExp(FILLER.source, 'gi'), (w) => `"${w}" says nothing: cut it`, own),
    ...each(text, new RegExp(RETIRED.source, 'gi'), () => 'a retired line: say what goes wrong, such as "it can pass every test and still be wrong"', own),
    ...each(text, names, (w) => `write ${NAMES[w]}, not ${w}`),
  ]
}

// The voice rules plus curly quotes only, for the text of a built page.
export const textProblems = (text: string) => [...each(text, /["']/g, (q) => `straight quote ${q}, write “ ” or ’`), ...wordProblems(text)]

// The text a slide shows: no speaker notes, code, styles, scripts or tags.
export const slideText = (md: string) => md
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/```[\s\S]*?```|`[^`\n]*`/g, ' ')
  .replace(/<(style|script)\b[\s\S]*?<\/\1>/g, ' ')
  .replace(/<[^>]*>/g, ' ')

// The markup rules: a citation hangs on the word before it (a space before it lets "[5]." wrap
// onto a line of its own), and a quote pulled out of the text names who said it in a <cite>.
export function markupProblems(html: string) {
  const pulls = [...html.matchAll(/<p class="pull">(.*?)<\/p>/g)].filter((m) => /^[“"]/.test(m[1]) && !m[1].includes('<cite>'))
  return [
    ...[...html.matchAll(/\s<sup class="cite">\[(.*?)\]/g)].map((m) => `a space before citation [${m[1].replace(/<[^>]*>/g, '')}] lets it wrap onto its own line: attach it to the word before`),
    ...pulls.map((m) => `pull quote "${m[1].replace(/<[^>]*>/g, '').slice(0, 40)}…" needs its speaker in a <cite>`),
  ]
}

export const pageProblems = (html: string) => [...markupProblems(html), ...textProblems(visibleText(html))]
