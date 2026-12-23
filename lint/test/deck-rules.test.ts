import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deckProblems, type DeckView, type SlideState } from '../deck-rules.ts'

const slide = { left: 0, top: 0, right: 960, bottom: 540 }
const state = (over: Partial<SlideState> = {}): SlideState => ({ n: 1, title: 'The brakes were the accelerator', icon: '/favicon.png', nav: { left: 0, top: 545, right: 300, bottom: 590 }, buttons: ['Go to previous slide', 'Go to next slide', 'Presenter Mode'], slide, text: '25×', texts: [{ text: 'A', left: 60, top: 60, right: 200, bottom: 100 }], ...over })
const view = (over: Partial<SlideState> = {}, name = 'desktop'): DeckView => ({ view: name, origin: '127.0.0.1:1', hosts: ['127.0.0.1:1'], states: [state(over)] })
const run = (views: DeckView[], frame: Pick<SlideState, 'nav'> | null = { nav: null }) => deckProblems({ slug: 'p', title: 'The brakes were the accelerator', views, frame })

test('a clean deck passes', () => {
  assert.deepEqual(run([view()]), [])
})

test("Slidev's default title and a different title both fail", () => {
  assert.deepEqual(run([view({ title: 'The brakes were the accelerator - Slidev' })]), ['/slides/p/: the tab title "The brakes were the accelerator - Slidev" is Slidev\'s default: set titleTemplate in scripts/deck-public.ts'])
  assert.deepEqual(run([view({ title: 'How to go faster' })]), ['/slides/p/: the tab title "How to go faster" isn\'t the post\'s title "The brakes were the accelerator"'])
  assert.deepEqual(deckProblems({ slug: 'p', title: null, views: [view({ title: 'Anything' })], frame: null }), [])
})

test('the favicon must be the site\'s own', () => {
  const msg = (icon: string) => `/slides/p/: the favicon is ${icon}: use the site's own (scripts/deck/favicon.png, inlined)`
  assert.deepEqual(run([view({ icon: 'https://cdn.jsdelivr.net/gh/slidevjs/slidev/assets/favicon.png' })]), [msg('https://cdn.jsdelivr.net/gh/slidevjs/slidev/assets/favicon.png')])
  assert.deepEqual(run([view({ icon: '//cdn.example/x.png' })]), [msg('//cdn.example/x.png')])
  assert.deepEqual(run([view({ icon: 'http://x.example/f.png' })]), [msg('http://x.example/f.png')])
  assert.deepEqual(run([view({ icon: null })]), [msg('missing')])
  assert.deepEqual(run([view({ icon: 'data:image/png;base64,AAAA' })]), [])
  assert.deepEqual(run([view({ icon: `https://cdn.example/${'a'.repeat(100)}` })]), [msg(`https://cdn.example/${'a'.repeat(100)}`.slice(0, 80))])
})

test('a request to another host fails', () => {
  assert.deepEqual(run([{ ...view(), hosts: ['127.0.0.1:1', 'cdn.jsdelivr.net'] }]), ['/slides/p/ (desktop): loads from cdn.jsdelivr.net: a public deck only loads from this site'])
})

test('speaker tools in the nav fail, and Presenter Mode on a phone', () => {
  assert.deepEqual(run([view({ buttons: ['Go to next slide', 'Show drawing toolbar', 'Change sync settings'] })]), ['/slides/p/ slide 1 (desktop): the nav offers Show drawing toolbar, Change sync settings, which is for the speaker: hide it in scripts/deck-public.ts'])
  assert.deepEqual(run([view({}, 'phone')]), ['/slides/p/ slide 1 (phone): the nav offers Presenter Mode, which is for the speaker: hide it in scripts/deck-public.ts'])
  assert.deepEqual(run([view({}, 'phone landscape')]), [])
})

test('a nav over the slide fails, one beside or under it passes', () => {
  assert.deepEqual(run([view({ nav: { left: 0, top: 500, right: 300, bottom: 540 } })]), ["/slides/p/ slide 1 (desktop): Slidev's nav covers the slide: it belongs in the strip under it (DECK_CSS)"])
  assert.deepEqual(run([view({ nav: { left: 0, top: 539.5, right: 300, bottom: 580 } })]), [])
  assert.deepEqual(run([view({ nav: null })]), [])
})

test('a number with the letter x fails, × and words with x pass', () => {
  const msg = (x: string) => `/slides/p/ slide 1 (desktop): "${x}" uses the letter x: write × (U+00D7), as the rest of the deck does`
  assert.deepEqual(run([view({ text: 'CI jobs up 25x' })]), [msg('25x')])
  assert.deepEqual(run([view({ text: 'about 1.56x longer' })]), [msg('1.56x')])
  assert.deepEqual(run([view({ text: '25× and 10x' })]), [msg('10x')])
  assert.deepEqual(run([view({ text: 'xAI, 2x2 grid, box' })]), [])
})

test('text outside the slide fails, by more than 2px', () => {
  assert.deepEqual(run([view({ texts: [{ text: 'Every change twice', left: 60, top: 520, right: 400, bottom: 545 }] })]), ['/slides/p/ slide 1 (desktop): "Every change twice" sticks out of the slide'])
  assert.deepEqual(run([view({ texts: [{ text: 'edge', left: -2, top: -2, right: 962, bottom: 542 }] })]), [])
  for (const t of [{ left: -3, top: 0, right: 10, bottom: 10 }, { left: 0, top: -3, right: 10, bottom: 10 }, { left: 0, top: 0, right: 963, bottom: 10 }]) {
    assert.equal(run([view({ texts: [{ text: 't', ...t }] })]).length, 1)
  }
})

test("Slidev's nav inside the post's frame fails", () => {
  assert.deepEqual(run([view()], { nav: { left: 0, top: 0, right: 1, bottom: 1 } }), ["/slides/p/ in the post's frame: Slidev's nav shows; the post has its own buttons"])
  assert.deepEqual(run([view()], null), [])
})

test('the same problem on several slides is listed once per slide', () => {
  const v = { ...view(), states: [state({ text: '2x' }), state({ text: '2x' })] }
  assert.equal(run([v]).length, 1)
})
