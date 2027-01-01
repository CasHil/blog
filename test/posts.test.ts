import assert from 'node:assert/strict'
import { test } from 'node:test'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { homeFigures } from '../scripts/home.ts'
import { HOME_FIGURES, LINT, THEME, checkPost, checkReadingList, parseVis, uncommitted, visErrors, weakClaims, type Post } from '../scripts/posts.ts'

test('a ::: vis block gives its props, step labels and caption', () => {
  const vis = parseVis('Ladder', '3', 'props: {"rungs": 4}\nstep: first\nstep: second\ncaption: The ladder\nnumbers: 1.56, 40 2\nxstep: not a step\nstep:tight\nignored line')
  assert.deepEqual(vis, { name: 'Ladder', steps: 3, props: { rungs: 4 }, labels: ['first', 'second', 'tight'], caption: 'The ladder', numbers: [1.56, 40, 2], buttons: '' })
})

test('buttons: keeps the reason stepping helps', () => {
  assert.equal(parseVis('X', '2', 'buttons: each stage builds on the last').buttons, 'each stage builds on the last')
})

test('a ::: vis block without steps or fields gets empty defaults', () => {
  assert.deepEqual(parseVis('Still', undefined, ''), { name: 'Still', steps: 0, props: {}, labels: [], caption: '', numbers: [], buttons: '' })
})

const post = (body: string, sources: Post['sources'] = {}): Post => ({
  slug: 'demo', map: '/nowhere', offset: 0, body, sources,
  title: 'Demo', summary: 'A demo post', date: '2026-12-18', ai: 'W', series: null, figure: 'gate',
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

const sourceErrors = (change: object) => checkPost(post('See [@paper].\n', { paper: { ...paper, ...change } }))
const errorsFor = (url: string) => sourceErrors({ url })

test('a source in one of my repos points at a commit or a tag, so a renamed file never breaks it', () => {
  const repo = 'https://github.com/CasHil/cashil.dev'
  for (const url of [`${repo}/blob/main/proof/record.mjs`, `${repo}/blob/main/proof/record.ts`, `${repo}/tree/master`]) {
    assert.match(errorsFor(url).join(), /^posts\/demo\/sources\.yaml: paper: url must point at a commit or a tag/, url)
  }
  for (const url of [`${repo}/blob/v1.0/main/a.ts`, `${repo}/tree/f009503`, repo, 'https://github.com/someone/else/blob/main/a.md']) assert.deepEqual(errorsFor(url), [], url)
})

test('the deck theme is the slidev-brand submodule', () => {
  assert.ok(existsSync(join(THEME, 'package.json')))
  assert.ok(existsSync(join(THEME, 'layouts')))
})

test('the site checks come from this repo\'s lint folder', () => {
  assert.ok(existsSync(join(LINT, 'site-check.ts')))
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

const vis = (steps: number, labels: string[], extra = {}) => ({ name: 'F', steps, props: {}, labels, caption: 'C', buttons: 'why', ...extra })

test('a figure with buttons needs a caption, two steps and a line for each step', () => {
  assert.deepEqual(visErrors(vis(3, ['a', 'b', 'c'])), [])
  assert.deepEqual(visErrors(vis(2, ['a', 'b'], { caption: '' })), ['figure F needs a caption'])
  assert.deepEqual(visErrors(vis(3, ['a', 'b'])), ['figure F has 3 steps but 2 step lines'])
  assert.deepEqual(visErrors(vis(2, ['a', 'b', 'c'])), ['figure F has 2 steps but 3 step lines'])
  const few = ['figure F has buttons, so it needs at least two steps and a step line for each']
  assert.deepEqual(visErrors(vis(1, ['a'])), few)
  assert.deepEqual(visErrors(vis(3, [])), few)
})

test('a figure without buttons plays by itself, so it has no step lines', () => {
  assert.deepEqual(visErrors(vis(3, [], { buttons: '' })), [])
  assert.deepEqual(visErrors(vis(0, [], { buttons: '' })), [])
  assert.deepEqual(visErrors(vis(2, ['a', 'b'], { buttons: '' })), ['figure F plays by itself, so it shows no step line: say it in the caption and remove the step: lines, or add buttons: with what the reader learns from stepping'])
})

test('checkPost names the line of a figure that is wrong', () => {
  const errors = checkPost(post('Intro.\n\n::: vis Bars 1\nstep: Same as the caption.\ncaption: Bars.\n:::\n'))
  assert.ok(errors.some((e) => e.startsWith('posts/demo/post.md:3: figure Bars plays by itself')), errors.join('\n'))
})

test('checkPost accepts a known home page figure and flags an unknown one', () => {
  assert.deepEqual(checkPost({ ...post('Text.\n'), figure: 'gate' }), [])
  assert.deepEqual(checkPost({ ...post('Text.\n'), figure: 'nope' }), ['posts/demo/post.md: figure must be a home page figure (HOME_FIGURES in scripts/posts.ts, drawn by scripts/home.ts)'])
})

test('a ::: vis step line gets curly quotes, as the page shows it', () => {
  assert.deepEqual(parseVis('X', '1', 'step: "Remove this comment": it\'s a rule.').labels, ['“Remove this comment”: it’s a rule.'])
})

test('a number backed only by weak sources fails, and names the claim', () => {
  const sources = { paper, blog: { ...paper, weak: true }, talk: { ...paper, weak: true } }
  const errors = checkPost(post('Teams ship 40% faster [@blog]. Nobody checked it [@talk; @paper].\n', sources))
  assert.deepEqual(errors, ['posts/demo/post.md:1: a number rests only on weak sources ([@blog]): cite the primary source, or cut the number: "…Teams ship 40% faster"'])
})

test('a weak source may back a claim without a number, or a number next to a primary source', () => {
  const sources = { paper, blog: { ...paper, weak: true } }
  assert.deepEqual(checkPost(post('As she puts it, slop begets slop [@blog].\n\nTeams ship 40% faster [@blog; @paper].\n\n1. A list item [@blog].\n', sources)), [])
})

test('weakClaims gives the claim before each citation that has only weak sources', () => {
  const sources = { a: { weak: true }, b: { weak: false }, c: {} }
  assert.deepEqual(weakClaims('Up 200% [@a]. Down 3% [@b]. Flat 0 [@c]. Words [@a].', sources), [{ claim: 'Up 200%', keys: ['a'] }])
})

test('weak must be a boolean', () => {
  const errors = checkPost(post('See [@paper].\n', { paper: { ...paper, weak: 'yes' } }))
  assert.deepEqual(errors, ['posts/demo/sources.yaml: paper: weak must be true or false'])
})

test('checkPost wants a key idea figure on every published post, not on a draft', () => {
  // Casper, 22 December 2026: the Olaf post went live without one.
  assert.deepEqual(checkPost({ ...post('Text.\n'), figure: undefined }), ['posts/demo/post.md: a published post needs figure: an animation of its key idea for the home page. Draw one (scripts/home.ts), add it to HOME_FIGURES in scripts/posts.ts and name it here'])
  assert.deepEqual(checkPost({ ...post('Text.\n'), figure: undefined, draft: true }), [])
})

test('every home page figure in HOME_FIGURES is drawn, and the other way round', () => {
  assert.deepEqual(Object.keys(homeFigures), HOME_FIGURES)
})

test('a figure\'s step count and props are not numbers a weak source has to back', () => {
  const body = '::: vis Ladder 2\nprops: {"stop": 1}\ncaption: A ladder [@blog].\n:::\n'
  const errors = checkPost(post(body, { blog: { ...paper, weak: true } }))
  assert.ok(!errors.some((e) => e.includes('weak sources')), errors.join('\n'))
})

test('weakClaims skips list numbers only at the start of a line, and survives an unknown key', () => {
  const sources = { a: { weak: true } }
  assert.deepEqual(weakClaims('1. Up 5% [@a].\n12. Words [@a].\nx2. Words [@a]. It rose by 3. Then [@a]. Gone [@nope]. 4 [@nope]', sources), [
    { claim: 'Up 5%', keys: ['a'] },
    { claim: '.\nx2. Words', keys: ['a'] },
    { claim: '. It rose by 3. Then', keys: ['a'] },
  ])
})

test('the weak-source error lists every key and ends with the last 70 characters of the claim', () => {
  const sources = { a: { ...paper, weak: true }, b: { ...paper, weak: true } }
  const long = `${'x'.repeat(80)} rose 5%`
  const [error] = checkPost(post(`${long} [@a; @b].\n`, sources))
  assert.equal(error, `posts/demo/post.md:1: a number rests only on weak sources ([@a], [@b]): cite the primary source, or cut the number: "…${long.slice(-70)}"`)
})

test('a figure caption with a number on a weak source fails, quoting the caption without the figure lines', () => {
  const body = '::: vis Ladder 2\nprops: {"stop": 1}\ncaption: Up 5% after the props: 2 [@blog].\n:::\n'
  const errors = checkPost(post(body, { blog: { ...paper, weak: true } }))
  assert.ok(errors.includes('posts/demo/post.md:1: a number rests only on weak sources ([@blog]): cite the primary source, or cut the number: "…caption: Up 5% after the props: 2"'), errors.join('\n'))
})

test('an empty source entry gets errors, not a crash', () => {
  const errors = checkPost(post('See [@paper].\n', { paper: JSON.parse('null') }))
  assert.ok(errors.includes('posts/demo/sources.yaml: paper: needs author and title'))
})

const problems = (change: object) => checkPost({ ...post('Text.\n'), ...change }).map((e) => e.replace('posts/demo/post.md: ', ''))

test('checkPost names every frontmatter field that is missing or wrong', () => {
  assert.deepEqual(problems({ title: '', summary: '' }), ['frontmatter needs title', 'frontmatter needs summary'])
  assert.deepEqual(problems({ date: '17-12-2026' }), ['date must be YYYY-MM-DD'])
  assert.deepEqual(problems({ series: 'nope' }), ['series nope is not in site.json'])
  assert.match(problems({ ai: 'nope' }).join(), /^frontmatter needs ai, one of /)
})

test('checkPost names what is wrong with a figure block', () => {
  assert.deepEqual(checkPost(post('::: vis Ladder\nprops: {}\n')), ['posts/demo/post.md:1: a ::: vis block needs a name and a closing ::: line'])
  const errors = checkPost(post('::: vis Ladder\nprops: {nope}\ncaption: The ladder\n:::\n'))
  assert.ok(errors.includes('posts/demo/post.md:1: no components/Ladder.vue'), errors.join('\n'))
  assert.ok(errors.includes('posts/demo/post.md:1: figure Ladder: props is not valid JSON'), errors.join('\n'))
})

test('checkPost checks where a source comes from', () => {
  assert.deepEqual(sourceErrors({ via: 'gone' }), ['posts/demo/sources.yaml: paper: via gone is not a source of this post'])
  assert.deepEqual(sourceErrors({ url: undefined }), ['posts/demo/sources.yaml: paper: needs url or where'])
  assert.match(sourceErrors({ category: 'nope' }).join(), /^posts\/demo\/sources\.yaml: paper: category must be one of /)
})

const item = { title: 'An article', author: 'A. Author', url: 'https://example.org/a', added: '2026-12-21', category: 'code' }

test('checkReadingList accepts a complete item and an empty list', () => {
  assert.deepEqual(checkReadingList([item]), [])
  assert.deepEqual(checkReadingList([]), [])
})

test('checkReadingList names the item and each missing field', () => {
  const errors = checkReadingList([item, { ...item, title: 'Second', author: '', added: undefined }])
  assert.deepEqual(errors, [
    'reading-list.yaml item 2 (Second): needs author',
    'reading-list.yaml item 2 (Second): needs added',
  ])
})

test('checkReadingList wants an https url and a known category', () => {
  const [url, category] = checkReadingList([{ ...item, url: 'http://example.org/a', category: 'nope' }])
  assert.match(url, /^reading-list\.yaml item 1 \(An article\): url must start with https:\/\/$/)
  assert.match(category, /^reading-list\.yaml item 1 \(An article\): category must be one of .*code/)
})

test('checkReadingList survives an empty entry', () => {
  const errors = checkReadingList([null])
  assert.equal(errors.filter((e) => e.startsWith('reading-list.yaml item 1: needs ')).length, 4)
  assert.ok(errors.some((e) => /category must be one of/.test(e)))
})

test('a numbered list marker is not a number, but a decimal at the start of a line is', () => {
  assert.deepEqual(checkPost(post('12. Open the page\n')), [])
  assert.equal(checkPost(post('1.5 times as many\n')).length, 1)
})

test('a quote is flagged even when a full stop and space follow words before it', () => {
  assert.equal(checkPost(post('"A quote. More words\n')).length, 1)
})

test('the error for an unsourced claim quotes the first 70 characters of its trimmed text', () => {
  const text = `Teams ship 40% faster ${'and faster '.repeat(10)}`
  const [error] = checkPost(post(`   ${text}\n`))
  assert.ok(error.endsWith(`"${text.trim().slice(0, 70)}…"`), error)
})

test('::: vis in the middle of a sentence is not a figure', () => {
  assert.deepEqual(checkPost(post('Write ::: vis Name to embed one.\n')), [])
})

test('a source needs an author and a title, each on its own', () => {
  for (const change of [{ author: undefined }, { title: undefined }]) {
    assert.ok(sourceErrors(change).includes('posts/demo/sources.yaml: paper: needs author and title'))
  }
})
