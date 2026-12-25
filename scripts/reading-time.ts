const BRYSBAERT_2019_NON_FICTION = { wordsPerMinute: 238, lettersPerWord: 4.6 }
const LETTERS_PER_MINUTE = BRYSBAERT_2019_NON_FICTION.wordsPerMinute * BRYSBAERT_2019_NON_FICTION.lettersPerWord

const UNREAD = /<sup class="cite"[\s\S]*?<\/sup>|<noscript>[\s\S]*?<\/noscript>|<[^>]+>|&#?\w+;/
const UNREAD_OR_LETTER = new RegExp(`${UNREAD.source}|(?<letter>[\\p{L}\\p{N}])`, 'gu')

export function readingMinutes(html: string) {
  const letters = [...html.matchAll(UNREAD_OR_LETTER)].filter((match) => match.groups?.letter).length
  return Math.max(1, Math.round(letters / LETTERS_PER_MINUTE))
}
