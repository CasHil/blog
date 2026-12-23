import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MARKER, previewComment, toRead } from '../scripts/preview-comment.ts'

const live = { slug: 'live', title: 'A live post', draft: false }
const draft = { slug: 'new-one', title: 'A [new] post', draft: true }
const other = { slug: 'other', title: 'Another draft', draft: true }
const posts = [live, draft, other]

test('it links the posts the PR touches, once each', () => {
  assert.deepEqual(toRead(posts, ['posts/new-one/post.md', 'posts/new-one/components/A.vue', 'scripts/maze.ts']), [draft])
  assert.deepEqual(toRead(posts, ['posts/live/sources.yaml']), [live])
})

test('a deleted post or a file next to the posts is not a post, so the drafts are linked', () => {
  assert.deepEqual(toRead(posts, ['posts/gone/post.md', 'posts/new-one', 'scripts/posts/live/x.ts']), [draft, other])
})

test('the comment links the post and the home page, and says what is a draft', () => {
  assert.equal(previewComment([live, draft], 'https://draft-7.example.dev', '0123456789abcdef'), `${MARKER}
### Read it before it's live

- **[A live post](https://draft-7.example.dev/posts/live/)**
- **[A \\[new\\] post](https://draft-7.example.dev/posts/new-one/)** (draft)
- [The home page](https://draft-7.example.dev/), drafts included

<sub>Built from 0123456. The links stay the same and follow every push.</sub>
`)
})
