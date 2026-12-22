// The glossary of a post: its own words, each with one meaning (posts/<slug>/glossary.yaml, optional).
//   <id>: { term, means }
// post.md introduces each term once, as a link to it: "keeps only the [peaks](#term-peak)". On the
// page a term unlocks when the reader gets to that link (scripts/progress.ts).
export interface Term { id: string, term: string, means: string }
type Entries = Record<string, Partial<Term> | null>
interface Post { slug: string, body: string, glossary?: Entries }

const LINK = /\]\(#term-([\w-]+)\)/g
const introduced = (body: string) => [...body.matchAll(LINK)].map((m) => m[1])

// The terms in the order the post introduces them, so the list grows at its end as you read.
export function terms({ body, glossary = {} }: Post): Term[] {
  return introduced(body).map((id) => ({ id, term: glossary[id]?.term ?? '', means: glossary[id]?.means ?? '' }))
}

function termErrors(id: string, entry: Partial<Term> | null, links: number): string[] {
  const errors: string[] = []
  if (!entry?.term || !entry.means) errors.push('needs term and means')
  if (/[\d"“”]/.test(entry?.means ?? '')) errors.push('means states a number or a quote, which needs a source: say it in the post instead')
  if (links !== 1) errors.push(`post.md must link to it once, where the word is introduced: [word](#term-${id}). It has ${links} links`)
  return errors
}

export function glossaryErrors({ slug, body, glossary = {} }: Post): string[] {
  const links = introduced(body)
  const at = `posts/${slug}/glossary.yaml`
  return [
    ...Object.entries(glossary).flatMap(([id, entry]) => termErrors(id, entry, links.filter((l) => l === id).length).map((e) => `${at}: ${id}: ${e}`)),
    ...links.filter((id) => !Object.hasOwn(glossary, id)).map((id) => `posts/${slug}/post.md: #term-${id} is not in glossary.yaml`),
  ]
}
