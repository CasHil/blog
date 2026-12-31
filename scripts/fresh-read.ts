// Every post is read by someone who has never seen it before it goes to a preview: they say what is
// awkward, unexplained or untrue, and where they would stop. `read:` in the frontmatter holds the
// fingerprint of the words they read, so a post that changed after that needs another read.
//   node lint/fresh-read.ts dist/site <slug> <folder>    saves what a reader sees, for the reader
//   node lint/fresh-read.ts --done <slug>                after the read and its fixes
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Post } from './posts.ts'

const STYLE_END = '</style>'
const withoutStyles = (figure: string) => figure.split('<style').map((part, i) => (i ? part.slice(part.indexOf(STYLE_END) + STYLE_END.length) : part)).join('')
const wordsOf = (figure: string) => withoutStyles(figure).replace(/#[0-9a-f]{6}\b/gi, '')

type Words = Pick<Post, 'title' | 'summary' | 'body'>

// The post and the words in its figures. How a figure looks isn't part of it.
export function fingerprint(post: Words, figures: string[]) {
  const words = [post.title, post.summary, post.body, ...figures.map(wordsOf)]
  return createHash('sha256').update(words.map((w) => w.trim()).join('\n')).digest('hex').slice(0, 10)
}

const figuresOf = (dir: string) => readdirSync(dir, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.vue') && !f.includes('node_modules')).toSorted().map((f) => readFileSync(join(dir, f), 'utf8'))

export const postFingerprint = (post: Words & Pick<Post, 'map'>) => fingerprint(post, figuresOf(post.map))

export function readError(slug: string, read: string | null | undefined, now: string) {
  if (read === now) return []
  const why = read == null ? 'nobody has read this post with fresh eyes' : 'the words changed after the last fresh read'
  return [`posts/${slug}/post.md: ${why}. Give it to a reader who has never seen it (scripts/fresh-read.ts says how), fix what they find, then run: node lint/fresh-read.ts --done ${slug}`]
}
