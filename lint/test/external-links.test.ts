import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answers, checkExternal, isBotBlocked } from '../external-links.ts'

const noWait = async () => {}
const timesOut = async () => { throw Object.assign(new Error('timed out'), { name: 'TimeoutError' }) }
const status = (code: number) => async () => ({ status: code, ok: code >= 200 && code < 300 })

test('a timeout on a bot-blocked host is a warning, not a dead link', async () => {
  const external = new Map([['https://peer.asee.org/36814.pdf', '/les/D1.2/']])
  const { dead, warnings } = await checkExternal(external, { fetch: timesOut, sleep: noWait })
  assert.deepEqual(dead, [])
  assert.deepEqual(warnings, ['/les/D1.2/ -> https://peer.asee.org/36814.pdf (TimeoutError)'])
})

test('a timeout on any other host is still a dead link', async () => {
  const external = new Map([['https://example.org/paper.pdf', '/les/D1.2/']])
  const { dead, warnings } = await checkExternal(external, { fetch: timesOut, sleep: noWait })
  assert.deepEqual(dead, ['/les/D1.2/ -> https://example.org/paper.pdf (TimeoutError)'])
  assert.deepEqual(warnings, [])
})

test('a bot-blocked link that answers gives no warning', async () => {
  const external = new Map([['https://peer.asee.org/36814.pdf', '/les/D1.2/']])
  assert.deepEqual(await checkExternal(external, { fetch: status(200), sleep: noWait }), { dead: [], warnings: [] })
})

test('subdomains of a listed host count, look-alike hosts do not', () => {
  assert.equal(isBotBlocked('https://peer.asee.org/x'), true)
  assert.equal(isBotBlocked('https://www.peer.asee.org/x'), true)
  assert.equal(isBotBlocked('https://notpeer.asee.org/x'), false)
  assert.equal(isBotBlocked('https://peer.asee.org.evil.test/x'), false)
})

test('answers: 404 is dead, 403 is bot blocking, 5xx after three tries', async () => {
  assert.equal(await answers('https://example.org/', { fetch: status(404), sleep: noWait }), 'HTTP 404')
  assert.equal(await answers('https://example.org/', { fetch: status(403), sleep: noWait }), null)
  let calls = 0
  const flaky = async () => { calls++; return { status: 503, ok: false } }
  assert.equal(await answers('https://example.org/', { fetch: flaky, sleep: noWait }), 'HTTP 5xx')
  assert.equal(calls, 3)
})
