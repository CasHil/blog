import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { section, siteHeader } from '../scripts/menu.ts'

const source = stripTypeScriptTypes(readFileSync(new URL('../scripts/menu-button.ts', import.meta.url), 'utf8'))
const script = source.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n')

test('section: posts and series under Posts, the reading list under Reading list, the rest under neither', () => {
  assert.equal(section('/'), '/')
  assert.equal(section('/posts/x/'), '/')
  assert.equal(section('/series/agentic/'), '/')
  assert.equal(section('/reading/'), '/reading/')
  assert.equal(section('/ai/'), '')
  assert.equal(section('/x/posts/'), '')
  assert.equal(section('/x/reading/'), '')
})

test('siteHeader: the name, a Menu button that controls the nav, the links, then the menu script', () => {
  assert.equal(siteHeader({ title: 'A & B', portfolio: 'https://x.dev/?a&b', path: '/reading/' }), `<header class="top"><a class="brand" href="/">A &amp; B <span class="brand-sub">Blog</span></a><button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav"><span class="menu-label">Menu</span><span class="menu-icon" aria-hidden="true"><span></span><span></span></span></button><nav class="top-nav" id="site-nav" aria-label="Site"><a href="/"><span class="menu-name">Posts</span></a><a href="/reading/" aria-current="page"><span class="menu-name">Reading list</span></a><a href="https://x.dev/?a&amp;b">Portfolio<span class="ext" aria-hidden="true">↗</span></a></nav></header>
<script>${script}</script>`)
})

test('siteHeader marks Posts as current on a post', () => {
  const html = siteHeader({ title: 'T', portfolio: 'https://x.dev', path: '/posts/p/' })
  assert.ok(html.includes('<a href="/" aria-current="page"><span class="menu-name">Posts</span></a><a href="/reading/"><span class="menu-name">Reading list</span></a>'))
})

test('the menu script toggles aria-expanded and the label, and closes on Escape', () => {
  const html = siteHeader({ title: 'T', portfolio: '/p', path: '/' })
  assert.ok(!html.includes('// '))
  for (const part of ["button.setAttribute('aria-expanded', String(open))", "open ? 'Close' : 'Menu'", "e.key !== 'Escape'", 'button.focus()', "header.classList.add('has-menu')", "addEventListener('pageshow'"]) assert.ok(script.includes(part), part)
})

test('the tab slides to the next page only while the header is in view', () => {
  const listeners: Record<string, (e: object) => void> = {}
  let bottom = 58
  const button = { querySelector: () => ({}), setAttribute() {}, addEventListener() {} }
  const header = { getBoundingClientRect: () => ({ bottom }), querySelector: () => button, querySelectorAll: () => [], classList: { add() {}, toggle() {} }, addEventListener() {} }
  runInNewContext(script, { document: { querySelector: () => header, addEventListener() {} }, addEventListener: (name: string, run: (e: object) => void) => { listeners[name] = run } })
  for (const name of ['pageswap', 'pagereveal']) {
    let skipped = 0
    const viewTransition = { skipTransition: () => { skipped += 1 } }
    bottom = 58
    listeners[name]({ viewTransition })
    assert.equal(skipped, 0, name)
    bottom = 0
    listeners[name]({ viewTransition })
    assert.equal(skipped, 1, name)
    listeners[name]({ viewTransition: null })
  }
})
