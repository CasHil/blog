import { test } from 'node:test'
import assert from 'node:assert/strict'
import { axeProblems, focusProblems, groupByWidth, linkProblems, motionProblems, overflowProblem, ringProblems, skipLinkProblems, targetProblems, textProblems } from '../a11y-rules.mjs'

test('targetProblems: the 15px phone nav link of December 2026 (37 x 44) fails, 44 x 44 passes', () => {
  assert.deepEqual(targetProblems([{ w: 37.4, h: 44, text: 'Posts' }, { w: 44, h: 44, text: 'Reading list' }, { w: 120, h: 43.6, text: 'Portfolio' }]),
    ['tap target "Posts" is 37.4px x 44px, under 44 x 44px'])
})

test('textProblems: 15px captions fail and are grouped per element, 16px passes', () => {
  const texts = [
    { size: 15, text: 'With coding agents', where: 'figcaption' },
    { size: 15, text: 'Second caption', where: 'figcaption' },
    { size: 16, text: 'Body', where: 'p' },
    { size: 15.96, text: 'Rounding', where: 'p' },
  ]
  assert.deepEqual(textProblems(texts), ['text 15px (figcaption) under 16px: "With coding agents" and 1 more'])
})

test('overflowProblem: a page wider than the window fails, one pixel of rounding passes', () => {
  assert.deepEqual(overflowProblem({ scrollWidth: 508, clientWidth: 320, widest: 'div.wide' }), ['page scrolls sideways: 508px wide in a 320px window (widest: div.wide)'])
  assert.deepEqual(overflowProblem({ scrollWidth: 321, clientWidth: 320, widest: 'none' }), [])
})

test('focusProblems and motionProblems name each element', () => {
  assert.deepEqual(focusProblems(['Home']), ['"Home" shows no focus ring when reached with Tab'])
  assert.deepEqual(motionProblems(['canvas']), ['"canvas" still animates with prefers-reduced-motion: reduce'])
})

test('linkProblems: "here" and "read more" fail, a link that names its target passes', () => {
  const links = [{ text: 'here', href: '/x/' }, { text: ' Read more ', href: '/y/' }, { text: 'my latest post', href: '/posts/a/' }, { text: 'Where it goes', href: '/z/' }]
  assert.deepEqual(linkProblems(links), ['link "here" to /x/ doesn\'t say where it goes', 'link " Read more " to /y/ doesn\'t say where it goes'])
})

test('axeProblems: one line per failing element', () => {
  const violations = [{ id: 'link-in-text-block', impact: 'serious', help: 'Links must be distinguishable', nodes: [{ target: ['a.back'] }, { target: ['iframe', 'a'] }] }]
  assert.deepEqual(axeProblems(violations), [
    'axe link-in-text-block (serious): a.back: Links must be distinguishable',
    'axe link-in-text-block (serious): iframe a: Links must be distinguishable',
  ])
})

test('groupByWidth: the same problem at several widths is one line', () => {
  const problems = [
    { path: '/', width: 320, message: 'x: y' },
    { path: '/', width: 390, message: 'x: y' },
    { path: '/', width: 390, message: 'x: y' },
    { path: '/ai/', width: 320, message: 'x: y' },
  ]
  assert.deepEqual(groupByWidth(problems), ['/ @320, 390px: x: y', '/ai/ @320px: x: y'])
})

test('ringProblems: the figure buttons\' 2px ring among 3px links fails, one ring for all passes', () => {
  const ring = 'solid 3px +2px'
  assert.deepEqual(ringProblems([{ name: 'Posts', ring }, { name: 'Back', ring: 'solid 2px +2px' }, { name: 'Next', ring }]),
    ['"Back" has focus ring solid 2px +2px, the rest solid 3px +2px: use the one :focus-visible rule in site.css'])
  assert.deepEqual(ringProblems([{ name: 'a', ring }, { name: 'b', ring }]), [])
  assert.deepEqual(ringProblems([]), [])
})

test('skipLinkProblems: the first Tab stop must be a skip link to an existing #main', () => {
  assert.deepEqual(skipLinkProblems({ href: '#main', target: true }), [])
  assert.deepEqual(skipLinkProblems({ href: '/', name: 'Casper Hildebrand' }), ['the first stop for Tab is "/", not a skip link to #main: put <a class="skip" href="#main"> first in <body> and id="main" on <main>'])
  assert.equal(skipLinkProblems({ href: '#main', target: false }).length, 1)
  assert.match(skipLinkProblems({ href: null, name: 'Menu' })[0], /is "Menu"/)
  assert.match(skipLinkProblems(null)[0], /is nothing,/)
})
