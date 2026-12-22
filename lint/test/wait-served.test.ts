import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { builtFiles, servedAt, waitServed } from '../wait-served.ts'

const NEW: Record<string, string> = { '/': 'new home', '/posts/a/': 'new post', '/site.css': 'new css' }

// A host that answers each request with whatever `answer` says, next to a small build on disk
async function withHost(answer: (path: string, request: number) => string, run: (dist: string, url: string) => Promise<void>) {
  const dist = mkdtempSync(join(tmpdir(), 'served-'))
  mkdirSync(join(dist, 'posts', 'a'), { recursive: true })
  writeFileSync(join(dist, 'index.html'), 'new home')
  writeFileSync(join(dist, 'posts', 'a', 'index.html'), 'new post')
  writeFileSync(join(dist, 'site.css'), 'new css')
  writeFileSync(join(dist, '404.html'), 'not found')
  writeFileSync(join(dist, '_headers'), 'never served')
  let request = 0
  const server = createServer((req, res) => { res.end(answer(req.url ?? '', request++)) })
  await new Promise<void>((done) => { server.listen(0, '127.0.0.1', done) })
  try {
    await run(dist, `http://127.0.0.1:${(server.address() as AddressInfo).port}`)
  } finally {
    server.close()
    rmSync(dist, { recursive: true })
  }
}
// Cloudflare adds its own script to a page
const fresh = (path: string) => (path === '/' ? `${NEW[path]}<script>(function(){function c(){var b=a.contentDocument}})()</script>` : NEW[path] ?? 'not found')

test('a built file is looked up at the address Pages serves it at', () => {
  assert.deepEqual(['index.html', 'posts/a/index.html', '404.html', 'a b.css'].map(servedAt), ['/', '/posts/a/', '/no-such-page', '/a%20b.css'])
})

test('files Pages keeps to itself are left out', () => withHost(fresh, async (dist) => {
  assert.deepEqual(builtFiles(dist), ['404.html', 'index.html', 'posts/a/index.html', 'site.css'])
}))

test('it waits while the host mixes old and new files, and starts counting again after an old one', () => {
  let css = 0
  // The stylesheet: old, new, old again, and new from then on
  const mixed = (path: string) => (path === '/site.css' && [0, 2].includes(css++) ? 'old css' : fresh(path))
  return withHost(mixed, async (dist, url) => {
    assert.deepEqual(await waitServed(dist, url, { rounds: 3, pause: 1 }), [])
    assert.equal(css, 6)
  })
})

test('it names the files that stay old', () => withHost((path) => (path === '/site.css' ? 'old css' : fresh(path)), async (dist, url) => {
  assert.deepEqual(await waitServed(dist, url, { pause: 1, limit: 30 }), ['site.css'])
}))
