import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { retryOnce, retrySyncOnce } from '../retry.ts'
import { assetsOf, pageExists, samePage, stripInjected } from '../same-page.ts'
import { productionOf, promote, stage } from '../staging.ts'

const timeout = () => Object.assign(new Error('page.goto: Timeout 30000ms exceeded.\nCall log: …'), { name: 'TimeoutError' })
const quiet = () => {}

// retryOnce: the slide that took over 30 s to load, the screenshot that timed out

test('retryOnce: a step that times out once succeeds on the second try, with a warning', async () => {
  let calls = 0
  const warnings: string[] = []
  const result = await retryOnce(async () => { if (++calls === 1) throw timeout(); return 'loaded' }, 'loading /dia/R2.5/#/4', (w) => warnings.push(w))
  assert.equal(result, 'loaded')
  assert.equal(calls, 2)
  assert.deepEqual(warnings, ['loading /dia/R2.5/#/4 failed (TimeoutError: page.goto: Timeout 30000ms exceeded.); trying once more'])
})

test('retryOnce: a step that works is run once, without a warning', async () => {
  let calls = 0
  const warnings: string[] = []
  assert.equal(await retryOnce(async () => { calls++; return 1 }, 'x', (w) => warnings.push(w)), 1)
  assert.equal(calls, 1)
  assert.deepEqual(warnings, [])
})

test('retryOnce: a second failure is thrown, and there is no third try', async () => {
  let calls = 0
  await assert.rejects(retryOnce(async () => { calls++; throw timeout() }, 'x', quiet), { name: 'TimeoutError' })
  assert.equal(calls, 2)
})

// retrySyncOnce and promote(): the Cloudflare upload that dropped its connection

test('retrySyncOnce: exit 1 then 0 gives the second result', () => {
  const results = [{ status: 0, stdout: 'ok' }, { status: 1, stdout: '' }]
  const warnings: string[] = []
  assert.deepEqual(retrySyncOnce(() => results.pop() ?? { status: 2, stdout: 'a third try' }, 'uploading to staging', (w) => warnings.push(w)), { status: 0, stdout: 'ok' })
  assert.deepEqual(warnings, ['uploading to staging failed (exit 1); trying once more'])
})

test('retrySyncOnce: exit 0 runs once', () => {
  let calls = 0
  retrySyncOnce(() => { calls++; return { status: 0 } }, 'x', quiet)
  assert.equal(calls, 1)
})

function stagedDist(sha: string) {
  const root = mkdtempSync(join(tmpdir(), 'staging-'))
  mkdirSync(join(root, 'site'))
  writeFileSync(join(root, 'staged.json'), JSON.stringify({ sha, url: 'https://staging.x.pages.dev' }))
  return join(root, 'site')
}

test('promote: an upload that fails once (EPIPE) is retried and goes live', (t) => {
  t.mock.method(console, 'warn', quiet)
  t.mock.method(process.stderr, 'write', () => true)
  const sha = 'a'.repeat(40)
  const statuses = [1, 0]
  const calls: string[][] = []
  const wrangler = (args: string[]) => { calls.push(args); return { status: statuses.shift() ?? 2, stdout: '', stderr: statuses.length ? '' : 'Error: write EPIPE' } }
  assert.deepEqual(promote({ wrangler, dist: stagedDist(sha), project: 'blog', sha, label: 'blog' }), { ok: true })
  assert.equal(calls.length, 2)
  assert.ok(calls.every((a) => a.includes('main')))
})

test('promote: an upload that fails twice is reported, not retried a third time', (t) => {
  t.mock.method(console, 'warn', quiet)
  const sha = 'b'.repeat(40)
  let calls = 0
  const wrangler = () => { calls++; return { status: 1, stdout: '', stderr: '' } }
  assert.deepEqual(promote({ wrangler, dist: stagedDist(sha), project: 'blog', sha, label: 'blog' }), { ok: false, message: 'uploading to production failed' })
  assert.equal(calls, 2)
})

test('stage: a failed upload stops before anything is compared', (t) => {
  t.mock.method(console, 'warn', quiet)
  const sha = 'c'.repeat(40)
  const calls: string[][] = []
  const wrangler = (args: string[]) => { calls.push(args); return { status: 1, stdout: '', stderr: '' } }
  assert.deepEqual(stage({ wrangler, dist: stagedDist(sha), project: 'blog', sha, label: 'blog' }), { ok: false, message: 'uploading to staging failed' })
  assert.equal(calls.length, 2)
  assert.ok(calls.every((a) => a.includes('staging')))
})

test('stage: an upload that prints no staging URL is reported', (t) => {
  t.mock.method(process.stdout, 'write', () => true)
  const sha = 'd'.repeat(40)
  const wrangler = () => ({ status: 0, stdout: 'Deployment complete: https://abc.blog.pages.dev', stderr: '' })
  const r = stage({ wrangler, dist: stagedDist(sha), project: 'blog', sha, label: 'blog' })
  assert.deepEqual(r, { ok: false, message: 'staging is up, but wrangler printed no staging URL to compare' })
})

test('productionOf: the live site is compared at its Pages address, not behind the domain\'s bot check', () => {
  assert.equal(productionOf('https://staging.blog-dz9.pages.dev'), 'https://blog-dz9.pages.dev')
})

test('pageExists: only a 404 is a new page, a bot check is a failure', () => {
  assert.equal(pageExists(200), true)
  assert.equal(pageExists(299), true)
  assert.equal(pageExists(404), false)
  for (const status of [199, 300, 403, 503]) assert.throws(() => pageExists(status), { message: `the server answered ${status}` })
  assert.throws(() => pageExists(undefined), { message: 'the server answered nothing' })
})

// samePage: skip the screenshot when nothing about the page changed

const INJECTED = '<script>(function(){function c(){var b=a.contentDocument||(a.contentWindow&&a.contentWindow.document);if(b){var d=b.createElement(\'script\');d.innerHTML="window.__CF$cv$params={r:\'a6c0f14d5fb69711\'}";}}})();</script>'
const page = (text: string, css = '/site.css') => `<html><head><link rel="stylesheet" href="${css}"><script src="/vis/app.js"></script></head><body><p>${text}</p><img src="/fig.svg"><a href="/les/B1.3/">B1.3</a></body></html>`

function site(files: Record<string, string>) {
  const requested: string[] = []
  const fetch = async (url: string) => {
    requested.push(url)
    const body = files[url]
    return { ok: body !== undefined, status: body === undefined ? 404 : 200, text: async () => body, arrayBuffer: async () => new TextEncoder().encode(body).buffer }
  }
  return { fetch, requested }
}

const B = 'https://staging.x.pages.dev'
const L = 'https://informatica.cashil.dev'
const assets = (prefix: string, css = 'body{}'): Record<string, string> => ({ [`${prefix}/site.css`]: css, [`${prefix}/vis/app.js`]: 'go()', [`${prefix}/fig.svg`]: '<svg/>' })

test('stripInjected removes only Cloudflare\'s challenge script', () => {
  assert.equal(stripInjected(`<p>a</p>${INJECTED}<script>keep()</script>`), '<p>a</p><script>keep()</script>')
})

test('assetsOf lists the stylesheets, scripts and images on the same site, not links or other sites', () => {
  const html = `${page('x')}<script src="https://other.example/x.js"></script><link rel="icon" href="/favicon.svg?v=2">`
  assert.deepEqual(assetsOf(html, `${L}/les/R1.5/`), ['/favicon.svg?v=2', '/fig.svg', '/site.css', '/vis/app.js'])
})

test('samePage: identical HTML (live has Cloudflare\'s script) and identical files is the same page', async () => {
  const { fetch } = site({ [`${B}/les/B4.5/`]: page('Opdracht 1'), [`${L}/les/B4.5/`]: page('Opdracht 1') + INJECTED, ...assets(B), ...assets(L) })
  assert.equal(await samePage({ path: '/les/B4.5/', built: B, live: L, fetch }), true)
})

test('samePage: one changed character in the HTML is a different page (the R1.5 full stop)', async () => {
  const { fetch } = site({ [`${B}/les/R1.5/`]: page('eerst. Het'), [`${L}/les/R1.5/`]: page('eerst Het'), ...assets(B), ...assets(L) })
  assert.equal(await samePage({ path: '/les/R1.5/', built: B, live: L, fetch }), false)
})

test('samePage: the same HTML with a changed stylesheet is a different page', async () => {
  const { fetch } = site({ [`${B}/les/B4.5/`]: page('x'), [`${L}/les/B4.5/`]: page('x'), ...assets(B, 'p{margin:0}'), ...assets(L) })
  assert.equal(await samePage({ path: '/les/B4.5/', built: B, live: L, fetch }), false)
})

test('samePage: a page or file that is missing on one side, or a request that throws, is not the same', async () => {
  const both: Record<string, string> = { [`${B}/les/B4.5/`]: page('x'), [`${L}/les/B4.5/`]: page('x'), ...assets(B), ...assets(L) }
  const noLive = { ...both }
  delete noLive[`${L}/les/B4.5/`]
  assert.equal(await samePage({ path: '/les/B4.5/', built: B, live: L, fetch: site(noLive).fetch }), false)
  const noAsset = { ...both }
  delete noAsset[`${B}/fig.svg`]
  assert.equal(await samePage({ path: '/les/B4.5/', built: B, live: L, fetch: site(noAsset).fetch }), false)
  assert.equal(await samePage({ path: '/les/B4.5/', built: B, live: L, fetch: async () => { throw timeout() } }), false)
})

test('samePage: a shared cache fetches each file once across pages', async () => {
  const files = { ...assets(B), ...assets(L) }
  for (const p of ['/les/A/', '/les/B/']) { files[B + p] = page(p); files[L + p] = page(p) }
  const { fetch, requested } = site(files)
  const cache = new Map()
  for (const path of ['/les/A/', '/les/B/']) assert.equal(await samePage({ path, built: B, live: L, fetch, cache }), true)
  assert.equal(requested.filter((u) => u.endsWith('/site.css')).length, 2)
})
