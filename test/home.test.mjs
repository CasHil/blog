import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DRAFT_TAG, LATEST, RACE, homeFigures, homeParts, ideaRow, postRowFor, raceRatio } from '../scripts/home.mjs'

const config = {
  hero: { title: 'Hook & more', lead: 'The <line>.' },
  series: { agentic: { title: 'Agentic & co' } },
  ai: { levels: { W: { label: 'AI collaboration' } } },
}
const post = (n, extra = {}) => ({ slug: `p${n}`, title: `Post ${n}`, summary: `Idea ${n}`, date: `2026-12-1${n}`, ai: 'W', series: null, deck: false, ...extra })

test('ideaRow without a figure, series or slides', () => {
  assert.equal(ideaRow(post(1), config), `<article class="idea">
<div class="idea-text">
<p class="when"><time datetime="2026-12-11" data-post="p1">11 December 2026</time> · <a href="/ai/">AI collaboration</a></p>
<h3><a href="/posts/p1/">Post 1</a></h3>
<p class="sub">Idea 1</p>
<div class="actions"><a class="button fill" href="/posts/p1/">Read the post</a></div>
</div>
</article>`)
})

test('ideaRow with a series, slides and the gate figure', () => {
  const row = ideaRow(post(2, { series: 'agentic', deck: true, figure: 'gate', title: 'A <b>', summary: 'x & y' }), config)
  assert.ok(row.startsWith('<article class="idea has-fig">\n<div class="idea-text">\n'))
  assert.ok(row.includes('2026</time> · <a href="/series/agentic/">Agentic &amp; co</a> · <a href="/ai/">'))
  assert.ok(row.includes('<h3><a href="/posts/p2/">A &lt;b&gt;</a></h3>\n<p class="sub">x &amp; y</p>'))
  assert.ok(row.includes('Read the post</a><a class="button line" href="/slides/p2/">Slides</a></div>\n</div>\n<figure class="gate-fig"'))
  assert.ok(row.endsWith('</script></article>'))
})

test('an unknown figure draws nothing', () => {
  assert.ok(ideaRow(post(3, { figure: 'nope' }), config).startsWith('<article class="idea">'))
})

test('the gate figure has its controls, its caption tied to the post, and the script', () => {
  const fig = homeFigures.gate(post(4))
  assert.ok(fig.startsWith('<figure class="gate-fig" aria-labelledby="gate-cap-p4">\n<div class="fig-modes" role="group" aria-label="Who decides what merges"><button type="button" data-mode="hand" aria-pressed="true">You review every PR</button><button type="button" data-mode="checks" aria-pressed="false">Checks go first</button></div>\n<canvas aria-hidden="true"></canvas>\n'))
  assert.ok(fig.includes('<p class="gate-counts"><span><b data-count="merged">0</b> merged</span><span><b data-count="back">0</b> sent back</span><span class="bad"><b data-count="bugs">0</b> bugs in main</span></p>\n<figcaption id="gate-cap-p4">AI agents open pull requests faster than anyone can read them. Let the checks go first and bounce the broken ones, so you only see green pull requests and decide one thing: is this what we want?</figcaption>\n</figure>\n<script>'))
  assert.ok(fig.includes("const fig = document.querySelector('.gate-fig')"))
})

test('the race figure has a button per step with its times, a lane per language, and the script as JavaScript', () => {
  const fig = homeFigures.race(post(5))
  assert.ok(fig.startsWith('<figure class="race-fig" data-cores="1" aria-labelledby="race-cap-p5">'))
  assert.ok(fig.includes('data-mode="work" data-c="379" data-rust="214" data-cores="1" data-times="0.56× C’s time." data-note="No copies, scans that stop early, lookups that are remembered." aria-pressed="false">Remove work</button>'))
  assert.equal(fig.match(/aria-pressed="true"/g).length, 1)
  assert.ok(fig.includes('data-lane="c"><span class="race-name">C, the original</span><span class="race-time">334 ms</span>'))
  assert.ok(fig.includes('data-lane="rust"><span class="race-name">Rust</span><span class="race-time">338 ms</span>'))
  assert.equal(fig.match(/class="race-core"/g).length, 5)
  assert.ok(fig.includes('<p class="race-result is-in"><b>1.01× C’s time.</b> The same work'))
  assert.ok(fig.includes('<figcaption id="race-cap-p5">'))
  assert.doesNotMatch(fig, /as string|<HTMLElement>|: number/)
})

test('the race shows the ratios the Olaf post states with their sources', async () => {
  const { readFileSync } = await import('node:fs')
  const text = readFileSync(new URL('../posts/olaf-in-rust/post.md', import.meta.url), 'utf8')
  assert.deepEqual(RACE.map(raceRatio), ['1.01×', '0.56×', '0.16×'])
  for (const r of RACE) assert.ok(text.includes(raceRatio(r)), `the post doesn't state ${raceRatio(r)}`)
})

test('the home page shows the latest three posts and leaves the rest as older', () => {
  assert.equal(LATEST, 3)
  const posts = [1, 2, 3, 4, 5].map((n) => post(n))
  const { older, band, featured } = homeParts(posts, config)
  assert.deepEqual(older.map((p) => p.slug), ['p4', 'p5'])
  assert.equal(band, `<section class="hero" aria-labelledby="hero-title">
<div class="hero-text">
<h1 id="hero-title">Hook &amp; more</h1>
<p class="lead">The &lt;line&gt;.</p>
<div class="actions"><a class="button fill" href="#latest">Latest posts</a><a class="button line" href="/reading/">Reading list</a></div>
</div>
</section>`)
  assert.equal(featured, `<section class="latest" aria-labelledby="latest">
<h2 id="latest">Latest posts</h2>
${posts.slice(0, 3).map((p) => ideaRow(p, config)).join('\n')}
</section>`)
})

test('one post says "Latest post"', () => {
  const { older, band, featured } = homeParts([post(1)], config)
  assert.deepEqual(older, [])
  assert.ok(band.includes('href="#latest">Latest post</a>'))
  assert.ok(featured.includes('<h2 id="latest">Latest post</h2>'))
})

test('no posts: no buttons and a line that the first is coming', () => {
  const { band, featured } = homeParts([], config)
  assert.ok(band.includes('<p class="lead">The &lt;line&gt;.</p>\n\n</div>'))
  assert.equal(featured, '<p class="under">The first post is on its way.</p>')
})

test('the hook has no decoration above or under the headline', async () => {
  // Casper, 20 December 2026: no eyebrow line above the headline and no accent bar under it.
  const { readFileSync } = await import('node:fs')
  const css = readFileSync(new URL('../scripts/site.css', import.meta.url), 'utf8')
  assert.doesNotMatch(css, /h1::(after|before)/)
  assert.doesNotMatch(css, /hero-kicker/)
  const { band } = homeParts([post(1)], config)
  assert.match(band, /^<section class="hero" aria-labelledby="hero-title">\n<div class="hero-text">\n<h1 id="hero-title">/)
})

test('a draft says so on its home card, after the AI label', () => {
  assert.equal(DRAFT_TAG, '<span class="draft-tag">Draft</span>')
  assert.ok(ideaRow(post(5, { draft: true }), config).includes('<a href="/ai/">AI collaboration</a> <span class="draft-tag">Draft</span></p>'))
  assert.ok(!ideaRow(post(5, { draft: false }), config).includes('draft-tag'))
})

test('a post in a list: title, summary, date, series, slides, AI label, and Draft for a draft', () => {
  const row = postRowFor(config)
  assert.equal(row(post(1, { series: 'agentic', deck: true, draft: true, title: 'A <b>', summary: 'x & y' })),
    '<li><a href="/posts/p1/"><span class="name">A &lt;b&gt;</span><span class="sub">x &amp; y</span><span class="when"><time datetime="2026-12-11" data-post="p1">11 December 2026</time> · Agentic &amp; co · slides · AI collaboration <span class="draft-tag">Draft</span></span></a></li>')
  assert.equal(row(post(2)),
    '<li><a href="/posts/p2/"><span class="name">Post 2</span><span class="sub">Idea 2</span><span class="when"><time datetime="2026-12-12" data-post="p2">12 December 2026</time> · AI collaboration</span></a></li>')
})
