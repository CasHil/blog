const BRYSBAERT_2019_NON_FICTION = { wordsPerMinute: 238, lettersPerWord: 4.6 }
const LETTERS_PER_MINUTE = BRYSBAERT_2019_NON_FICTION.wordsPerMinute * BRYSBAERT_2019_NON_FICTION.lettersPerWord

const NOT_READ = /<(sup class="cite"|noscript)[\s\S]*?<\/(sup|noscript)>/g
const TAG = /<[^>]+>/g
const ENTITY = /&#?\w+;/g
const LETTER = /[\p{L}\p{N}]/gu

export function readingMinutes(html: string) {
  const text = html.replace(NOT_READ, '').replace(TAG, '').replace(ENTITY, '')
  const letters = text.match(LETTER)?.length ?? 0
  return Math.max(1, Math.round(letters / LETTERS_PER_MINUTE))
}
