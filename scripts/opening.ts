// The opening rule: before the first heading, a published post gives the reader something to do.
// AGENTS.md, "The opening", says what makes a good one.
import { dirname, join } from 'node:path'
import { VIS, readIfThere, type Post } from './posts.ts'

type Read = (path: string) => string

// A figure the reader can use has a button, in its component or in one it shows, and no steps,
// because it doesn't play by itself.
function hasButton(path: string, read: Read): boolean {
  const text = read(path)
  return text.includes('<button') || [...text.matchAll(/from '(\.[^']+\.vue)'/g)].some(([, inner]) => hasButton(join(dirname(path), inner), read))
}

export function openingErrors({ slug, draft, body }: Pick<Post, 'slug' | 'draft' | 'body'>, read: Read) {
  const [opening] = body.split(/^## /m)
  const usable = [...opening.matchAll(VIS)].some(([, name, steps]) => Number(steps ?? 0) === 0 && hasButton(`components/${name}.vue`, read))
  if (draft || usable) return []
  return [`posts/${slug}/post.md: a published post opens with something the reader can do: put a figure with 0 steps and a button in it before the first heading. posts/olaf-in-rust/components/NoisyClip.vue is an example, and "The opening" in AGENTS.md says what makes a good one`]
}

export const readIn = (post: Post): Read => (path) => readIfThere(join(post.map, path))
