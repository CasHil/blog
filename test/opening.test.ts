import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openingErrors } from '../scripts/opening.ts'

const FILES: Record<string, string> = {
  'components/Tea.vue': "import Shop from '../shop/Shop.vue'\n<Shop />",
  'shop/Shop.vue': '<button @click="pay">Pay</button>',
  'components/Press.vue': '<button>Pay</button>',
  'components/Picture.vue': '<p>Pay</p>',
}
const read = (path: string) => FILES[path] ?? ''
const opens = (body: string, draft = false) => openingErrors({ slug: 'tea', draft, body }, read)
const figure = (name: string, steps = 0) => `::: vis ${name} ${steps}\ncaption: A shop\n:::\n`

test('a published post opens with a figure the reader can use', () => {
  assert.deepEqual(opens(`Can you buy it?\n\n${figure('Press')}\n## Later\n`), [])
  assert.deepEqual(opens(`Can you buy it?\n\n${figure('Tea')}`), [])
  assert.match(opens(`A story.\n\n## Later\n\n${figure('Press')}`)[0], /^posts\/tea\/post\.md: a published post opens with something the reader can do/)
  assert.equal(opens(`Look.\n\n${figure('Picture')}`).length, 1)
  assert.equal(opens(`Look.\n\n${figure('Press', 2)}`).length, 1)
  assert.deepEqual(opens('A story.\n', true), [])
})
