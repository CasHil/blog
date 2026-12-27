import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkSlides, claimsIn, componentText, slideText, splitSlides } from '../scripts/slide-claims.ts'
import { checkPost } from '../scripts/posts.ts'

const texts = (text: string) => claimsIn(text).map((c) => c.text)
const HOW = 'which post.md doesn\'t say: add it to the post with its source, cut it from the slide, or mark a made-up example with "illustration: <why>" in the slide\'s frontmatter'

// How the post must say the first claim in a text.
const pattern = (text: string) => claimsIn(text)[0].find ?? assert.fail(`no pattern for ${text}`)

function withDir(fn: (dir: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'deck-'))
  try {
    mkdirSync(join(dir, 'components'))
    return fn(dir)
  } finally {
    rmSync(dir, { recursive: true })
  }
}

test('splitSlides gives each slide its frontmatter, the headmatter going to the first', () => {
  const md = '---\ntheme: x\nlayout: cover\n---\n\n# One\n\n---\n\n# Two\n\n---\nlayout: quote\nby:Kent Beck\n---\n\nQuote\n'
  assert.deepEqual(splitSlides(md), [
    { meta: { theme: 'x', layout: 'cover' }, body: '\n\n# One\n\n' },
    { meta: {}, body: '\n\n# Two\n\n' },
    { meta: { layout: 'quote', by: 'Kent Beck' }, body: '\n\nQuote\n' },
  ])
})

test('splitSlides keeps a last part that looks like frontmatter as a slide, and reads CRLF files', () => {
  assert.deepEqual(splitSlides('---\r\na: 1\r\n---\r\nText\r\n---\r\nb: 2\r\n'), [
    { meta: { a: '1' }, body: '\nText\n' },
    { meta: {}, body: '\nb: 2\n' },
  ])
})

test('splitSlides takes indented lines as frontmatter, and text with a colon or a dash rule as a slide', () => {
  const [slide] = splitSlides('---\nlayout: end\n  nested: 1\n---\n# End\n')
  assert.deepEqual(slide, { meta: { layout: 'end' }, body: '\n# End\n' })
  const md = '---\na: 1\n---\nText\n---\nNote: this\nmore text\n---\nText with a: colon\n---\nok---\n--- not a rule\n'
  assert.deepEqual(splitSlides(md).map((s) => s.body), ['\nText\n', '\nNote: this\nmore text\n', '\nText with a: colon\n', '\nok---\n--- not a rule\n'])
})

test('claimsIn finds percentages, multiples, money, counts with a unit and long quotes', () => {
  assert.deepEqual(texts('Up 40% and 2.55 %, 25x and 4 ×, $20, € 1,500, 420 lines, 1.25 hours, 3  rows, 12 bytes, 3 data, “we tried not reading the code”'), [
    '40%', '2.55 %', '25x', '4 ×', '$20', '€ 1,500', '420 lines', '1.25 hours', '3  rows', '12 bytes', '3 data', '“we tried not reading the code”',
  ])
})

test('claimsIn skips the 1× baseline, short quotes, function words, numbers inside words and line breaks', () => {
  assert.deepEqual(texts('1× the time, “Dark” and “update the changelog”, “ three words here”, 6 are left, 2 of them, x2 box, 4xl, 12\nlines, v1.5 lines, 3 a'), [])
  assert.deepEqual(texts('“three  words here”'), [])
})

test('a multiple matches the post as N×, Nx, N times or the percentage it adds', () => {
  const m = pattern('1.56×')
  for (const ok of ['1.56× longer', '1.56x', '1.56 times', '56% longer', '56 % more']) assert.ok(m.test(ok), ok)
  for (const no of ['11.56×', '0.1.56x', '1.5×', '156%', '1.56 hours', '1.56xl', '156 times']) assert.ok(!m.test(no), no)
})

test('a percentage, money and a count match only the same number in the post', () => {
  const p = pattern('5.5%')
  assert.ok(p.test('rose 5.5 %') && !p.test('15.5%') && !p.test('5x5%') && !p.test('1.5.5%'))
  const money = pattern('$1.50')
  assert.ok(money.test('costs $1.50') && !money.test('costs $1x50'))
  const count = pattern('1,420 lines')
  assert.ok(count.test('from 1,420 to 111'))
  for (const no of ['11,420', '1,4200', '1,420%', '1,420×', '1,420 x', '1,420x', '2.1,420', '1x420']) assert.ok(!count.test(no), no)
})

test('a quote with an ellipsis matches when each part is in the post, whatever its case and closing marks', () => {
  const [q] = claimsIn('“Code comments are a smell… lint against new comments.”')
  assert.deepEqual(q.parts, ['code comments are a smell', 'lint against new comments'])
  assert.deepEqual(claimsIn('“It’s  fine, we said:”')[0].parts, ["it's fine, we said"])
  assert.deepEqual(claimsIn('“So close”… “one more prompt please”')[0].parts, ['one more prompt please'])
  assert.deepEqual(claimsIn('“…we stopped reading code”')[0].parts, ['we stopped reading code'])
  assert.deepEqual(claimsIn('“we are done here!?”')[0].parts, ['we are done here'])
})

test('componentText reads template text, static attributes and script strings, not bindings or style', () => {
  const vue = `<script setup lang="ts">
const rows = [{ name: 'Checks', note: '12 problems' }, { t: \`6 left\` }, { u: \`\${x} skip\` }]
</script>
<template>
  <div class="a" :style="{ width: \`\${w}%\` }" aria-label="40 dots" d="M0 0" max="5 rows" role="3 items">
    <span>{{ value }} 56% longer</span><span title="three words here">x</span><p>12{{ x }}lines</p><b>4</b><b>tiles</b>
  </div>
</template>
<style>.a { width: 90%; }</style>`
  const text = componentText(vue)
  for (const shown of ['56% longer', '40 dots', '5 rows', '3 items', 'three words here', 'Checks', '12 problems', '6 left', '12 lines', '4  tiles']) assert.ok(text.includes(shown), shown)
  for (const hidden of ['value', '90%', 'M0 0', 'skip', '"a"', 'width']) assert.ok(!text.includes(hidden), hidden)
})

test('componentText keeps the template, its attributes and the script strings apart', () => {
  assert.deepEqual(claimsIn(componentText("<script>const a = 'apples'</script><template><p>7</p></template>")), [])
  assert.deepEqual(claimsIn(componentText('<template><i title="7"></i></template>')), [])
  assert.equal(componentText('<style>.a { width: 90%; }</style>').trim(), '')
})

test('slideText shows the quote byline, Stat values, text props and the component\'s own text, not notes', () => {
  withDir((dir) => {
    writeFileSync(join(dir, 'components', 'Bars.vue'), '<template><p>1.56× as long</p></template>')
    const slide = { meta: { by: 'Kent Beck, 40 years' }, body: '\n# Head <Marker>x</Marker>\n\n<Stat :value="25" suffix="x" label="more CI jobs" class="big 3 rows" :at="1" />\n<Bars />\n<Missing />\n\n<!--\nA -> B, 90% in the notes\n-->\n' }
    const text = slideText(slide, join(dir, 'components'))
    for (const shown of ['Kent Beck, 40 years', '25x', 'more CI jobs', '1.56× as long', 'Head']) assert.ok(text.includes(shown), shown)
    for (const hidden of ['90%', '3 rows', 'suffix', '<Stat', '"1"', 'B,']) assert.ok(!text.includes(hidden), hidden)
    assert.ok(!text.includes('\nx\n'), 'a suffix on its own is not shown text')
  })
})

test('slideText of a slide without a byline or components is its text, with tags and lines kept apart', () => {
  assert.equal(slideText({ meta: {}, body: '<!-- note -->Plain' }, '/nowhere').trim(), 'Plain')
  assert.ok(!slideText({ meta: {}, body: '<Stat :value="3" />' }, '/nowhere').includes('3'))
  assert.ok(!slideText({ meta: {}, body: '<Stat suffix="%" />' }, '/nowhere').includes('%'))
  assert.deepEqual(claimsIn(slideText({ meta: {}, body: '<b>4</b><b>tiles</b>' }, '/nowhere')), claimsIn('4  tiles'))
  assert.deepEqual(claimsIn(slideText({ meta: { by: 'Beck 7' }, body: '<b>tiles</b>' }, '/nowhere')), [])
})

test('checkSlides fails on a claim the post lacks, names the slide, reads components and skips illustrations', () => {
  withDir((dir) => {
    writeFileSync(join(dir, 'components', 'Bars.vue'), '<template><p>9 bars</p></template>')
    const md = '---\ntheme: x\n---\n\n# Up 40% and “teams accumulate code faster than trust”\n\n---\n\n# 25x more jobs, 3  problems\n<Bars />\n\n---\nillustration: made up\n---\n\n# 12 problems\n'
    const post = { slug: 'demo', map: dir, body: 'It rose 40% [@a]. "Teams accumulate code faster than trust" [@b].\n' }
    assert.deepEqual(checkSlides(post, md), [
      `posts/demo/slides.md: slide 2 shows 25x, ${HOW}`,
      `posts/demo/slides.md: slide 2 shows 9 bars, ${HOW}`,
      `posts/demo/slides.md: slide 2 shows 3 problems, ${HOW}`,
    ])
    writeFileSync(join(dir, 'slides.md'), '---\ntheme: x\n---\n\n# 9 lines\n')
    assert.deepEqual(checkSlides(post), [`posts/demo/slides.md: slide 1 shows 9 lines, ${HOW}`])
  })
})

test('checkSlides fails a quote when only part of it is in the post', () => {
  const post = { slug: 'demo', map: '/nowhere', body: 'Small changes are easy to check [@a].\n' }
  assert.equal(checkSlides(post, '---\na: 1\n---\n“Small changes are easy to check… and easy to undo”\n').length, 1)
  assert.equal(checkSlides(post, '---\na: 1\n---\nA multi-word   message\n').length, 0)
})

test('checkPost checks the deck of a post that has one', () => {
  withDir((dir) => {
    writeFileSync(join(dir, 'slides.md'), '---\ntheme: x\n---\n\n# 9 lines\n')
    const post = { slug: 'demo', map: dir, offset: 0, body: 'Text.\n', sources: {}, title: 'Demo', summary: 'A demo', date: '2026-12-18', ai: 'W', figure: 'gate', series: null }
    assert.deepEqual(checkPost({ ...post, deck: true }), [`posts/demo/slides.md: slide 1 shows 9 lines, ${HOW}`])
    assert.deepEqual(checkPost({ ...post, deck: false }), [])
  })
})
