import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LINT, THEME, checkPost, parseVis, uncommitted } from '../scripts/posts.mjs'

test('a ::: vis block gives its props, step labels and caption', () => {
  const vis = parseVis('Ladder', '3', 'props: {"rungs": 4}\nstep: first\nstep: second\ncaption: The ladder\nignored line')
  assert.deepEqual(vis, { name: 'Ladder', steps: 3, props: { rungs: 4 }, labels: ['first', 'second'], caption: 'The ladder' })
})

test('a ::: vis block without steps or fields gets empty defaults', () => {
  assert.deepEqual(parseVis('Still', undefined, ''), { name: 'Still', steps: 0, props: {}, labels: [], caption: '' })
})

const post = (body, sources = {}) => ({
  slug: 'demo', map: '/nowhere', offset: 0, body, sources,
  title: 'Demo', summary: 'A demo post', date: '2026-12-18', ai: 'W', series: null,
})
const paper = { author: 'A. Author', title: 'A paper', category: 'research', url: 'https://example.org/paper', accessed: '2026-12-18' }

test('checkPost flags a number without a source', () => {
  const [error] = checkPost(post('Teams ship 40% faster.\n'))
  assert.match(error, /^posts\/demo\/post\.md:1: states a number or a quote without a source/)
})

test('checkPost accepts a cited number, an own block, a heading and code', () => {
  const body = 'Teams ship 40% faster [@paper].\n\n<!-- own -->\nI tried it 3 times.\n\n## Part 2\n\n```\nlet x = 42\n```\n'
  assert.deepEqual(checkPost(post(body, { paper })), [])
})

test('checkPost flags an unknown key and a source that is never cited', () => {
  const errors = checkPost(post('As shown [@missing].\n', { paper }))
  assert.deepEqual(errors, [
    'posts/demo/post.md:1: unknown source [@missing]',
    'posts/demo/sources.yaml: paper: never cited',
  ])
})

test('checkPost needs an https url with an accessed date', () => {
  const errors = checkPost(post('See [@paper].\n', { paper: { ...paper, url: 'http://example.org', accessed: undefined } }))
  assert.deepEqual(errors, [
    'posts/demo/sources.yaml: paper: url must start with https://',
    'posts/demo/sources.yaml: paper: needs accessed (the date the claim was checked)',
  ])
})

test('the deck theme is the slidev-brand submodule', () => {
  assert.ok(existsSync(join(THEME, 'package.json')))
  assert.ok(existsSync(join(THEME, 'layouts')))
})

test('the site checks come from this repo\'s lint folder', () => {
  assert.ok(existsSync(join(LINT, 'site-check.mjs')))
})

test('uncommitted lists a new file in porcelain form', () => {
  const dir = mkdtempSync(join(tmpdir(), 'blog-'))
  try {
    spawnSync('git', ['init', '--quiet'], { cwd: dir })
    writeFileSync(join(dir, 'new.txt'), 'x')
    assert.equal(uncommitted(dir), '?? new.txt')
  } finally {
    rmSync(dir, { recursive: true })
  }
})

test('checkPost accepts a known home page figure and flags an unknown one', () => {
  assert.deepEqual(checkPost({ ...post('Text.\n'), figure: 'gate' }), [])
  assert.deepEqual(checkPost({ ...post('Text.\n'), figure: 'nope' }), ['posts/demo/post.md: figure must be a home page figure (HOME_FIGURES in scripts/posts.mjs, drawn by scripts/home.mjs)'])
})

test('a ::: vis step line gets curly quotes, as the page shows it', () => {
  assert.deepEqual(parseVis('X', '1', 'step: "Remove this comment": it\'s a rule.').labels, ['“Remove this comment”: it’s a rule.'])
})
