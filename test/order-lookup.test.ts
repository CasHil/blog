import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { YOURS, findOrder, findOrderCode } from '../posts/which-code-to-read/components/orders.ts'

const file = join(import.meta.dirname, '../posts/which-code-to-read/components/orders.ts')

test('the code a reader sees in the order figure is the code that runs', () => {
  assert.ok(readFileSync(file, 'utf8').includes(`export ${findOrderCode}\n`))
})

test('the order page finds your order, and also the one before yours', () => {
  assert.equal(findOrder(YOURS)?.name, 'You')
  assert.equal(findOrder(YOURS - 1)?.name, 'Noor')
  assert.equal(findOrder(1), undefined)
})
