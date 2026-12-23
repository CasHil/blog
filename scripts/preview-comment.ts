// The comment on a PR that links the posts it changes on their preview, drafts included.
//   gh api --paginate repos/<repo>/pulls/<n>/files --jq '.[].filename' | node scripts/preview-comment.ts <preview-url> <sha>
// Prints Markdown. .github/workflows/preview.yml posts it and replaces it after every push.
// Tested in test/preview-comment.test.ts.
import { readFileSync } from 'node:fs'
import { readPosts } from './posts.ts'

export const MARKER = '<!-- blog-preview -->'

export interface PreviewPost { slug: string, title: string, draft?: boolean }

/** The posts a PR touches. When it touches none (only the preview itself changed), every draft. */
export function toRead<T extends PreviewPost>(posts: T[], files: string[]): T[] {
  const changed = new Set(files.map((f) => f.match(/^posts\/([^/]+)\//)?.[1]))
  const touched = posts.filter((p) => changed.has(p.slug))
  return touched.length ? touched : posts.filter((p) => p.draft)
}

const escapeText = (s: string) => s.replace(/[\\[\]<>*_`]/g, '\\$&')

export function previewComment(posts: PreviewPost[], url: string, sha: string): string {
  const links = posts.map((p) => `- **[${escapeText(p.title)}](${url}/posts/${p.slug}/)**${p.draft ? ' (draft)' : ''}`)
  return `${MARKER}
### Read it before it's live

${[...links, `- [The home page](${url}/), drafts included`].join('\n')}

<sub>Built from ${sha.slice(0, 7)}. The links stay the same and follow every push.</sub>
`
}

if (import.meta.main) {
  const [url, sha] = process.argv.slice(2)
  const files = readFileSync(0, 'utf8').split('\n').filter(Boolean)
  process.stdout.write(previewComment(toRead(readPosts(), files), url, sha))
}
