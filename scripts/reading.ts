// The reading list page: the books, then the articles by topic. Kept out of site.ts so the tests
// can call it (site.ts builds the whole site when imported).
import { BOOK_ICONS, TOPIC_ICONS } from './icons.ts'
import type { Book, ReadingItem } from './posts.ts'
import { esc, readingRow } from './sources-list.ts'

export function bookItem(b: Book) {
  return `<li>${BOOK_ICONS[b.icon ?? '']}<div class="book-head"><h3><a href="${esc(b.url)}" rel="noopener"><cite>${esc(b.title)}</cite></a></h3><p class="when">${esc(b.author)}, ${b.year}</p></div><p class="sub">${esc(b.note)}</p></li>`
}

const shelf = (items: Book[], size: string) => `<ul class="books ${size}">\n${items.map(bookItem).join('\n')}\n</ul>`

// The large books come first, then the rest.
export function booksSection(books: Book[]) {
  return `<section class="rl-part" id="books">
<h2>${TOPIC_ICONS.books}Books</h2>
${shelf(books.filter((b) => b.large), 'books-large')}
${shelf(books.filter((b) => !b.large), 'books-small')}
</section>`
}

// The articles by category (categories.reading in site.json, in that order), newest first in each.
export function articleGroups(list: ReadingItem[], labels: Record<string, string>) {
  return Object.keys(labels).map((c) => ({ c, items: list.filter((r) => r.category === c) })).filter((g) => g.items.length)
}

const jump = (id: string, label: string) => `<a href="#${id}">${TOPIC_ICONS[id]}${esc(label)}</a>`

export function readingContent(books: Book[], list: ReadingItem[], labels: Record<string, string>) {
  const groups = articleGroups(list, labels)
  return `<nav class="src-index rl-index" aria-label="Topics">${jump('books', 'Books')}${groups.map((g) => jump(g.c, labels[g.c])).join('')}</nav>
${booksSection(books)}
<section class="rl-part">
<h2>Articles</h2>
${groups.map((g) => `<section class="rl-group" id="${g.c}">
<h3>${TOPIC_ICONS[g.c]}${esc(labels[g.c])}</h3>
<ul class="list reading">
${g.items.map(readingRow).join('\n')}
</ul>
</section>`).join('\n')}
</section>`
}
