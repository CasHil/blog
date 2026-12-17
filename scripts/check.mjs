#!/usr/bin/env node
// Check every post's sources and the reading list (see posts.mjs for the rules).
//   pnpm run check
import { checkAll } from './posts.mjs'

const { posts, list, errors } = checkAll()
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
const n = posts.reduce((s, p) => s + Object.keys(p.sources).length, 0)
console.log(`ok: ${posts.length} posts, ${n} sources, ${list.length} reading-list items`)
