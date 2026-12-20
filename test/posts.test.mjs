import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LINT, THEME, checkPost, parseVis, uncommitted, visErrors } from '../scripts/posts.mjs'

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

const vis = (steps, labels, caption = 'C') => ({ name: 'F', steps, props: {}, labels, caption })

test('a figure needs a caption, and step lines that match its steps', () => {
  assert.deepEqual(visErrors(vis(3, ['a', 'b', 'c'])), [])
  assert.deepEqual(visErrors(vis(3, [])), [])
  assert.deepEqual(visErrors(vis(0, [], '')), ['figure F needs a caption'])
  assert.deepEqual(visErrors(vis(3, ['a', 'b'])), ['figure F has 3 steps but 2 step lines'])
  assert.deepEqual(visErrors(vis(2, ['a', 'b', 'c'])), ['figure F has 2 steps but 3 step lines'])
})

test('a one-step figure has no step line: its caption says what it shows', () => {
  assert.deepEqual(visErrors(vis(1, [])), [])
  assert.deepEqual(visErrors(vis(1, ['The same as the caption'])), ['figure F has one step, so it shows no step line: say it in the caption and remove the step: line'])
})

test('checkPost names the line of a figure that is wrong', () => {
  const errors = checkPost(post('Intro.\n\n::: vis Bars 1\nstep: Same as the caption.\ncaption: Bars.\n:::\n'))
  assert.ok(errors.includes('posts/demo/post.md:3: figure Bars has one step, so it shows no step line: say it in the caption and remove the step: line'), errors.join('\n'))
})
