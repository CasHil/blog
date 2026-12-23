#!/usr/bin/env node
// Check every post's sources and the reading list (see posts.ts for the rules), and that a fresh
// reader has read each post as it is now (fresh-read.ts).
//   pnpm run check
import { postFingerprint, readError } from './fresh-read.ts'
import { checkAll } from './posts.ts'

const { posts, list, errors } = checkAll()
errors.push(...posts.flatMap((p) => readError(p.slug, p.read, postFingerprint(p))))
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
const n = posts.reduce((s, p) => s + Object.keys(p.sources).length, 0)
console.log(`ok: ${posts.length} posts, ${n} sources, ${list.length} reading-list items`)
