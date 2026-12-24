import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { YOU, YOURS, findOrder, findOrderCode, findOwnOrder, findOwnOrderCode, orders } from '../posts/which-code-to-read/components/orders.ts'

const file = join(import.meta.dirname, '../posts/which-code-to-read/components/orders.ts')

test('the code a reader sees in the order figure is the code that runs', () => {
  assert.ok(readFileSync(file, 'utf8').includes(`export ${findOrderCode}\n`))
  assert.ok(readFileSync(file, 'utf8').includes(`export ${findOwnOrderCode}\n`))
  assert.ok(findOwnOrderCode.includes(' && order.customer === visitor'))
})

test('the order page finds your order, and also the one before yours', () => {
  assert.equal(findOrder(YOURS)?.name, 'You')
  assert.equal(findOrder(YOURS - 1)?.name, 'Noor')
  assert.equal(findOrder(1), undefined)
})

test('with the check, a visitor finds only their own order', () => {
  assert.deepEqual(orders.filter((o) => findOwnOrder(o.number, YOU)).map((o) => o.number), [YOURS])
})

test('nobody lives at the made-up addresses: their postcodes are for PO boxes', () => {
  const boxes = ['97', '30', '25', '65', '10', '23', '35']
  for (const order of orders.slice(0, -1)) {
    const [, town, rest] = order.address.match(/, (\d\d)(0\d) [A-Z]{2} [A-Z]/) ?? []
    assert.ok(boxes.includes(town) && rest, order.address)
  }
})
