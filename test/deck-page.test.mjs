import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { publicDeckIndex, rewriteDeckIndex } from '../scripts/deck-page.mjs'

const built = '<!DOCTYPE html>\n<html>\n<head>\n<title>Deck</title>\n</head>\n<body>\n  <div id="app"></div>\n</body>\n</html>\n'

test('publicDeckIndex mounts the deck in <main>, the landmark axe asks for', () => {
  const html = publicDeckIndex(built)
  assert.match(html, /<main id="app"><\/main>/)
  assert.doesNotMatch(html, /<div id="app">/)
})

test('publicDeckIndex keeps the controls on screen and hides the nested sync and settings buttons', () => {
  const html = publicDeckIndex(built)
  assert.ok(html.startsWith('<!DOCTYPE html>\n<html>\n<head>\n<title>Deck</title>\n<style>'), 'the <style> goes at the end of <head>, after the title')
  const style = html.match(/<style>([^<]*)<\/style>\n<\/head>/)?.[1]
  assert.equal(style, '.slidev-slide-container>.absolute.bottom-0.left-0{opacity:.85!important}.slidev-slide-container>.absolute.bottom-0.left-0:hover,.slidev-slide-container>.absolute.bottom-0.left-0:focus-within{opacity:1!important}div:has(>button>button[title="Change sync settings"]),div:has(>button>button[title="More Options"]),.w-1px:has(+div>button>button[title="Change sync settings"]){display:none!important}nav .opacity-50{opacity:.8!important}')
})

test('rewriteDeckIndex rewrites index.html in the deck folder in place', () => {
  const dir = mkdtempSync(join(tmpdir(), 'deck-'))
  writeFileSync(join(dir, 'index.html'), built)
  rewriteDeckIndex(dir)
  assert.equal(readFileSync(join(dir, 'index.html'), 'utf8'), publicDeckIndex(built))
})
