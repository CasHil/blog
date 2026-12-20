// The rules of a11y-check.mjs that axe doesn't cover, as plain functions of what the browser
// measured, so they are tested in test/a11y-rules.test.mjs without a browser.
//   - Navigation links and buttons are at least 44 x 44 CSS px (Apple HIG, WCAG 2.5.5).
//   - Text on a phone is at least 16 px; captions, dates and footers included. Citation
//     numbers (sup) are the one exception: they mark a link, they aren't read as text.
//   - Nothing scrolls sideways at 320 px, the width of a 1280 px screen at 400 % zoom (WCAG 1.4.10).
//   - Every element that takes keyboard focus shows it (WCAG 2.4.7), with the same ring: one
//     width, style and offset for links and buttons alike (the colour may follow the background).
//   - The first stop for Tab is a skip link to the page's main content (WCAG 2.4.1).
//   - With reduced motion, nothing on the page moves (WCAG 2.3.3).
//   - A link says where it goes on its own: no "here", "read more" (WCAG 2.4.4).
export const MIN_TARGET = 44
export const MIN_TEXT = 16
export const VAGUE_LINK = /^(here|click here|read more|more|link|this|this page|read|go)$/i

const px = (n) => `${Math.round(n * 10) / 10}px`

export function targetProblems(targets) {
  return targets
    .filter((t) => t.w < MIN_TARGET - 0.5 || t.h < MIN_TARGET - 0.5)
    .map((t) => `tap target "${t.text}" is ${px(t.w)} x ${px(t.h)}, under ${MIN_TARGET} x ${MIN_TARGET}px`)
}

export function textProblems(texts) {
  const groups = new Map()
  for (const t of texts.filter((x) => x.size < MIN_TEXT - 0.05)) {
    const key = `${px(t.size)} (${t.where})`
    groups.set(key, [...(groups.get(key) ?? []), t.text])
  }
  return [...groups].map(([key, all]) => `text ${key} under ${MIN_TEXT}px: "${all[0]}"${all.length > 1 ? ` and ${all.length - 1} more` : ''}`)
}

export function overflowProblem({ scrollWidth, clientWidth, widest }) {
  return scrollWidth > clientWidth + 1 ? [`page scrolls sideways: ${scrollWidth}px wide in a ${clientWidth}px window (widest: ${widest})`] : []
}

export function focusProblems(unmarked) {
  return unmarked.map((name) => `"${name}" shows no focus ring when reached with Tab`)
}

// rings: { name, ring } for every stop of Tab, ring like "solid 3px +2px".
export function ringProblems(rings) {
  const counts = new Map()
  for (const r of rings) counts.set(r.ring, (counts.get(r.ring) ?? 0) + 1)
  const usual = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0]
  return rings.filter((r) => r.ring !== usual).map((r) => `"${r.name}" has focus ring ${r.ring}, the rest ${usual}: use the one :focus-visible rule in site.css`)
}

// first: the first element Tab reaches, as { href, target } (target: the element it points to exists).
export function skipLinkProblems(first) {
  if (first?.href === '#main' && first.target) return []
  return [`the first stop for Tab is ${first ? `"${first.href ?? first.name}"` : 'nothing'}, not a skip link to #main: put <a class="skip" href="#main"> first in <body> and id="main" on <main>`]
}

export function motionProblems(moving) {
  return moving.map((name) => `"${name}" still animates with prefers-reduced-motion: reduce`)
}

export function linkProblems(links) {
  return links.filter((l) => VAGUE_LINK.test(l.text.trim())).map((l) => `link "${l.text}" to ${l.href} doesn't say where it goes`)
}

export function axeProblems(violations) {
  return violations.flatMap((v) => v.nodes.map((n) => `axe ${v.id} (${v.impact}): ${n.target.join(' ')}: ${v.help}`))
}

export function groupByWidth(problems) {
  const widths = new Map()
  for (const { path, width, message } of problems) {
    const key = `${path}: ${message}`
    widths.set(key, [...new Set([...(widths.get(key) ?? []), width])])
  }
  return [...widths].map(([key, ws]) => key.replace(': ', ` @${ws.join(', ')}px: `))
}
