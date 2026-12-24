import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DRAFT_TAG, MAZE, ORDERS, PAY, RACE, afterPost, homeFigures, homeParts, ideaRow, mazeRoute, postRow, raceRatio, searchSteps } from '../scripts/home.ts'

const config = {
  hero: { title: 'Hook & more', lead: 'The <line>.' },
}
const post = (n: number, extra = {}) => ({ slug: `p${n}`, title: `Post ${n}`, summary: `Idea ${n}`, date: `2026-12-1${n}`, ai: 'W', series: null, deck: false, ...extra })

test('ideaRow without a figure, series or slides', () => {
  assert.equal(ideaRow(post(1)), `<article class="idea">
<div class="idea-text">
<p class="when"><time datetime="2026-12-11">11 December 2026</time></p>
<h3><a href="/posts/p1/">Post 1</a></h3>
<p class="sub">Idea 1</p>
<div class="actions"><a class="button fill" href="/posts/p1/">Read the post</a></div>
</div>
</article>`)
})

test('the newest post says so on its date line, with a heading of its own', () => {
  const row = ideaRow(post(1, { draft: true }), true)
  assert.ok(row.includes('<p class="when">Latest post, <time datetime="2026-12-11">11 December 2026</time> <span class="draft-tag">Draft</span></p>\n<h2><a href="/posts/p1/">Post 1</a></h2>\n<p class="sub">'))
})

test('ideaRow with the gate figure, without its series or slides', () => {
  const row = ideaRow(post(2, { series: 'agentic', deck: true, figure: 'gate', title: 'A <b>', summary: 'x & y' }))
  assert.ok(row.startsWith('<article class="idea has-fig">\n<div class="idea-text">\n'))
  assert.ok(row.includes('<h3><a href="/posts/p2/">A &lt;b&gt;</a></h3>\n<p class="sub">x &amp; y</p>'))
  assert.ok(row.includes('Read the post</a></div>\n</div>\n<figure class="gate-fig"'))
  assert.ok(row.endsWith('</script></article>'))
})

test('an unknown figure draws nothing', () => {
  assert.ok(ideaRow(post(3, { figure: 'nope' })).startsWith('<article class="idea">'))
})

test('the gate figure has its controls, its caption tied to the post, and the script', () => {
  const fig = homeFigures.gate(post(4))
  assert.ok(fig.startsWith('<figure class="gate-fig" aria-labelledby="gate-cap-p4">\n<div class="gate-road" role="group" aria-label="Who decides what merges"><canvas aria-hidden="true"></canvas><button type="button" data-mode="checks" data-note="The checks send the broken ones back. You only decide whether it’s what you want." aria-pressed="false"><i aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="on" d="M6.5 12.5l4 4 7.5-8.5"/><path class="off" d="M12 6v12M6 12h12"/></svg></i>Checks first</button><button type="button" data-mode="hand" data-note="You read every line yourself. The queue grows, and bugs still get through." aria-pressed="true"><i aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5.5 19c0-4 3-6 6.5-6s6.5 2 6.5 6"/></svg></i>Only you</button></div>\n'))
  assert.ok(fig.includes('<span class="bad"><b data-count="bugs">0</b> bugs in main</span></p>\n<figcaption id="gate-cap-p4">You read every line yourself. The queue grows, and bugs still get through.</figcaption>\n</figure>\n<script>'))
  assert.match(fig, /const found = document\.querySelector\s*\('\.gate-fig'\)/)
  assert.doesNotMatch(fig, /interface |<HTMLElement>|: number/)
})

test('the race figure has a button per step with its times, a lane per language, and the script as JavaScript', () => {
  const fig = homeFigures.race(post(5))
  assert.ok(fig.startsWith('<figure class="race-fig" data-cores="1" aria-labelledby="race-cap-p5">'))
  assert.ok(fig.includes('data-mode="work" data-c="1.00×" data-rust="0.56×" data-cores="1" data-times="0.56× C’s time." data-note="No copies, scans that stop early, cached lookups." aria-pressed="false" style="--at:0.5"><span>Remove work</span></button>'))
  assert.equal(fig.match(/aria-pressed="true"/g)?.length, 1)
  assert.ok(fig.includes('data-lane="c"><span class="race-name">C, the original</span><span class="race-time">1.00×</span>'))
  assert.ok(fig.includes('data-lane="rust"><span class="race-name">Rust</span><span class="race-time">1.01×</span>'))
  assert.equal(fig.match(/class="race-core"/g)?.length, 5)
  assert.ok(fig.includes('<p class="race-result is-in"><b>1.01× C’s time.</b> The same work'))
  assert.ok(fig.includes('<figcaption id="race-cap-p5">'))
  assert.doesNotMatch(fig, /as string|<HTMLElement>|: number/)
})

test('the maze search counts the fewest steps, and an unreachable node is never reached', () => {
  assert.deepEqual(searchSteps({ nodes: [0, 0, 0, 0, 0], edges: [[0, 1], [2, 1], [0, 2], [2, 3]] }), [0, 1, 1, 2, Infinity])
})

test('the route to the answer goes one step at a time, along edges', () => {
  const route = mazeRoute(MAZE)
  assert.deepEqual(route, [0, 1, 4, 8, 12, 15])
  assert.ok(route.slice(1).every((n, i) => MAZE.edges.some((e) => e.includes(n) && e.includes(route[i]))))
})

test('in the maze the answer is found last, after every other place', () => {
  const steps = searchSteps(MAZE)
  const goal = steps.pop()
  assert.equal(goal, 5)
  assert.ok(steps.every((s) => s < goal))
})

test('the maze figure has both ways, a finished question first, and the script as JavaScript', () => {
  const fig = homeFigures.maze(post(6))
  assert.ok(fig.startsWith('<figure class="maze-fig" data-mode="ask" aria-labelledby="maze-cap-p6">'))
  assert.equal(fig.match(/aria-pressed="true"/g)?.length, 1)
  assert.ok(fig.includes('data-note="You have the answer, but you don’t know how to get there." aria-pressed="true">Ask AI</button>'))
  assert.ok(fig.includes('<path class="maze-edge on-route" data-step="1" d="M30 130L110 75"/>'))
  assert.ok(fig.includes('<circle class="maze-node maze-start" data-step="0" cx="30" cy="130" r="17"/><circle class="maze-node" data-step="1" cx="110" cy="75" r="10"/>'))
  assert.ok(fig.includes('<circle class="maze-node maze-goal" data-step="5" cx="450" cy="130" r="17"/>'))
  assert.equal(fig.split('class="maze-edge').length - 1, MAZE.edges.length)
  assert.equal(fig.split('class="maze-edge on-route"').length - 1, 5)
  assert.ok(fig.includes('<figcaption id="maze-cap-p6">'))
  assert.doesNotMatch(fig, /<HTMLElement>|: number/)
})

test('the race shows the ratios the Olaf post states with their sources', async () => {
  const { readFileSync } = await import('node:fs')
  const text = readFileSync(new URL('../posts/olaf-in-rust/post.md', import.meta.url), 'utf8')
  assert.deepEqual(RACE.map(raceRatio), ['1.01×', '0.56×', '0.16×'])
  for (const r of RACE) assert.ok(text.includes(raceRatio(r)), `the post doesn't state ${raceRatio(r)}`)
})

test('the tea shop figure is finished without JavaScript: the test passed, you could not pay', () => {
  const fig = homeFigures.pay(post(6))
  assert.ok(fig.startsWith('<figure class="pay-fig" data-shown="new" aria-labelledby="pay-cap-p6">\n<figcaption id="pay-cap-p6">'))
  assert.ok(fig.includes('<div class="pay-glow"><button type="button" data-mode="old">Pull this glow off</button></div>'))
  assert.ok(fig.includes('</figcaption>\n<div class="pay-shop"><div class="pay-page">'))
  assert.deepEqual(PAY.map((p) => [p.old[0], p.new[0]]), [['✓', '✓'], ['✓', '✕']])
  assert.ok(fig.includes('<p class="pay-row"><span>The test</span> <b data-old="✓ Passed" data-new="✓ Passed">✓ Passed</b></p>\n<p class="pay-row"><span>You</span> <b data-old="✓ Can pay" data-new="✕ Can’t pay">✕ Can’t pay</b></p>\n</figure>'))
  assert.doesNotMatch(fig, /<HTMLElement>|: string/)
})

const cells = (texts: string[]) => texts.map((text, i) => `<span style="--i:${i}" aria-hidden="${i !== 1}">${text}</span>`).join('')

test('the order page figure is finished without JavaScript: one ID lower is somebody else', () => {
  const fig = homeFigures.order(post(7))
  assert.ok(fig.startsWith('<figure class="order-fig" data-at="1" style="--at:1" aria-label="An order page that shows any order you ask for">\n<div class="order-pull"><svg viewBox="0 0 24 24" aria-hidden="true">'))
  assert.ok(fig.includes('</svg><p><b>Add an order page</b><span>By an agent. Nobody read the code.</span></p></div>\n<div class="order-page" aria-atomic="true">\n<div class="order-id">\n'))
  assert.ok(fig.includes(`<p><span>Order ID</span> <b role="img" aria-label="1041">#104<span class="roll wheel">${cells(['2', '1', '0'])}</span></b></p>`))
  assert.match(fig, /role="group" aria-label="Change the order ID"><button type="button" data-step="-1" aria-label="One ID higher"><svg .*<button type="button" data-step="1" aria-label="One ID lower"><svg /)
  assert.deepEqual(ORDERS, [
    { id: '1042', Tea: 'Sencha, 100 g', Name: 'You', Address: 'Your own address' },
    { id: '1041', Tea: 'Earl Grey, 100 g', Name: 'Noor', Address: 'Lindekade 12, 3508 KB Utrecht' },
    { id: '1040', Tea: 'Assam, 250 g', Name: 'Tom', Address: 'Molenpad 3, 2302 BC Leiden' },
  ])
  for (const label of ['Tea', 'Name', 'Address'] as const) assert.ok(fig.includes(`<p class="order-line"><span>${label}</span> <b><span class="roll">${cells(ORDERS.map((o) => o[label]))}</span></b></p>`))
  assert.match(fig, /--i:0" aria-hidden="true"><svg [^/]*\/><path d="M7 [^/]*\/><\/svg>It works<\/span><span style="--i:1" aria-hidden="false"><svg [^/]*\/><path d="M8 [^/]*\/><\/svg>That’s somebody else’s order<\/span><span style="--i:2" aria-hidden="true"><svg .*<\/svg>That’s somebody else’s order</)
  assert.doesNotMatch(fig, />undefined<|figcaption|<HTMLElement>|: string/)
})

test('a post ends on a way to answer and two older posts, and the oldest one on the newest', () => {
  const contact = { label: 'LinkedIn', url: 'https://example.com/me' }
  const posts = [post(4), post(3), post(2), post(1)]
  assert.equal(afterPost(posts, 'p3', contact), `<section class="after" aria-label="After this post">
<p>Questions, or something I got wrong? Tell me on <a href="https://example.com/me">LinkedIn</a>.</p>
<h2>Read another one</h2>
<div class="after-more">${[2, 1].map((n) => `<a href="/posts/p${n}/"><b>Post ${n}</b><span>Idea ${n}</span></a>`).join('')}</div>
</section>`)
  assert.deepEqual(afterPost(posts, 'p1', contact).match(/p\d/g), ['p4', 'p3'])
  assert.ok(!afterPost([post(3)], 'p3', contact).includes('after-more'))
})

test('the home page has the latest post in the band, and every other one below it with its figure', () => {
  const posts = [1, 2, 3, 4, 5].map((n) => post(n))
  const { band, featured } = homeParts(posts, config)
  assert.equal(band, `<section class="hero" aria-labelledby="hero-title">
<div class="hero-text">
<h1 id="hero-title">Hook &amp; more</h1>
<p class="lead">The &lt;line&gt;.</p>
</div>
${ideaRow(posts[0], true)}
</section>`)
  assert.equal(featured, `<section class="latest" aria-labelledby="more">
<h2 id="more">More posts</h2>
${posts.slice(1).map((p) => ideaRow(p)).join('\n')}
</section>`)
})

test('one post: it is in the band and nothing follows', () => {
  const { band, featured } = homeParts([post(1)], config)
  assert.ok(band.includes(ideaRow(post(1), true)))
  assert.equal(featured, '')
})

test('no posts: a line that the first is coming', () => {
  const { band, featured } = homeParts([], config)
  assert.ok(band.includes('<p class="lead">The &lt;line&gt;.</p>\n</div>\n<p class="under">The first post is on its way.</p>\n</section>'))
  assert.equal(featured, '')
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

test('a draft says so on its home card, after the date', () => {
  assert.equal(DRAFT_TAG, '<span class="draft-tag">Draft</span>')
  assert.ok(ideaRow(post(5, { draft: true })).includes('2026</time> <span class="draft-tag">Draft</span></p>'))
  assert.ok(!ideaRow(post(5, { draft: false })).includes('draft-tag'))
})

test('a post in a list: title, summary, date, and Draft for a draft', () => {
  assert.equal(postRow(post(1, { series: 'agentic', deck: true, draft: true, title: 'A <b>', summary: 'x & y' })),
    '<li><a href="/posts/p1/"><span class="name">A &lt;b&gt;</span><span class="sub">x &amp; y</span><span class="when"><time datetime="2026-12-11">11 December 2026</time> <span class="draft-tag">Draft</span></span></a></li>')
  assert.equal(postRow(post(2)),
    '<li><a href="/posts/p2/"><span class="name">Post 2</span><span class="sub">Idea 2</span><span class="when"><time datetime="2026-12-12">12 December 2026</time></span></a></li>')
})
