// The drawings on the reading list: one per book, showing its key idea, and one per topic.
// Indigo lines with one sunflower part, the part the idea is about. They sit next to the words
// that say the same thing, so a screen reader skips them.
const svg = (size: number, body: string) => `<svg class="rl-icon" viewBox="0 0 ${size} ${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${size === 64 ? 2.5 : 2}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
const ACCENT = 'fill="#f2b705"'

export const BOOK_ICONS: Record<string, string> = {
  // One thin slice through every layer.
  tracer: svg(64, `<rect x="6" y="10" width="52" height="12" rx="2"/><rect x="6" y="26" width="52" height="12" rx="2"/><rect x="6" y="42" width="52" height="12" rx="2"/><rect x="27" y="4" width="10" height="56" rx="2" ${ACCENT}/>`),
  // A deep module: a small interface on top of a lot of functionality.
  deep: svg(64, `<rect x="8" y="16" width="48" height="43" rx="3"/><rect x="23" y="5" width="18" height="11" rx="2" ${ACCENT}/><path d="M32 24v6M32 30 20 38M32 30l12 8M20 42v5M44 42v5M24 51h16"/><circle cx="20" cy="40" r="3"/><circle cx="44" cy="40" r="3"/><circle cx="20" cy="51" r="3"/><circle cx="44" cy="51" r="3"/>`),
  // Two people, one shared language: the overlap of two speech bubbles.
  language: svg(64, `<path d="M24 19h16v18H24z" ${ACCENT} stroke="none"/><path d="M9 7h28a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H20l-8 8v-8H9a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3z"/><path d="M27 19h28a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3h-3v8l-8-8H27a3 3 0 0 1-3-3V22a3 3 0 0 1 3-3z"/>`),
  // A design tree with one branch worked out.
  tree: svg(64, `<path d="M32 16v8M32 24 14 34M32 24l18 10M14 42l-4 8M14 42l8 8M50 42v8"/><circle cx="32" cy="10" r="6" ${ACCENT}/><circle cx="14" cy="38" r="5"/><circle cx="50" cy="38" r="5" ${ACCENT}/><circle cx="9" cy="54" r="4"/><circle cx="24" cy="54" r="4"/><circle cx="50" cy="54" r="4" ${ACCENT}/>`),
  // The same work again every day: a sun inside a loop.
  daily: svg(64, `<path d="M55 26A24 24 0 0 0 11 21M9 38a24 24 0 0 0 44 5"/><path d="M11 9v12h12M53 55V43H41"/><circle cx="32" cy="32" r="9" ${ACCENT}/>`),
  // One line out of place moves back in line with the rest.
  tidy: svg(64, `<rect x="8" y="8" width="30" height="10" rx="2"/><rect x="26" y="27" width="30" height="10" rx="2" ${ACCENT}/><path d="M18 32H8M13 27l-5 5 5 5"/><rect x="8" y="46" width="30" height="10" rx="2"/>`),
  // A seam in old code: the wall is cracked open at one place, and a new part slots in there.
  seam: svg(64, `<path d="M24 8H9a3 3 0 0 0-3 3v42a3 3 0 0 0 3 3h15M40 8h15a3 3 0 0 1 3 3v42a3 3 0 0 1-3 3H40"/><path d="M14 20h10M14 32h6M14 44h10M40 20h10M44 32h6M40 44h10"/><path d="M32 6v10M32 48v10" stroke-dasharray="3 5"/><rect x="26" y="23" width="12" height="18" rx="2" ${ACCENT}/>`),
  tradeoff: svg(64, `<path d="M32 7v50M20 57h24M13 14l38 8M13 14v9M51 22v9"/><path d="M5 26v15c0 4 16 4 16 0V26"/><ellipse cx="13" cy="26" rx="8" ry="3"/><path d="M43 34v15c0 4 16 4 16 0V34" ${ACCENT}/><ellipse cx="51" cy="34" rx="8" ry="3" ${ACCENT}/>`),
}

export const TOPIC_ICONS: Record<string, string> = {
  books: svg(32, `<rect x="4" y="5" width="6" height="22" rx="1"/><rect x="10" y="9" width="6" height="18" rx="1" ${ACCENT}/><path d="m18.5 8.5 5.3-1.5 5 18.5-5.3 1.5z"/>`),
  // Everything around the model.
  harness: svg(32, `<path d="M10 4H6a2 2 0 0 0-2 2v4M22 4h4a2 2 0 0 1 2 2v4M10 28H6a2 2 0 0 1-2-2v-4M22 28h4a2 2 0 0 0 2-2v-4"/><circle cx="16" cy="16" r="6" ${ACCENT}/>`),
  code: svg(32, `<path d="m10 9-7 7 7 7M22 9l7 7-7 7"/><path d="m18.5 6-5 20" stroke="#f2b705" stroke-width="3.5"/>`),
  teams: svg(32, `<circle cx="11" cy="10" r="5"/><path d="M2 27v-2a7 7 0 0 1 7-7h4a7 7 0 0 1 4 1.2"/><circle cx="22" cy="14" r="4.5" ${ACCENT}/><path d="M14 28a8 6.5 0 0 1 16 0z" ${ACCENT}/>`),
}
