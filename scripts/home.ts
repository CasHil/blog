import { browserScript } from './browser-script.ts'
import { YOURS, findOrder } from '../posts/which-code-to-read/components/orders.ts'
import type { Post, SiteConfig } from './posts.ts'
import { esc, longDate } from './sources-list.ts'

// The race in the Olaf post's figure: milliseconds to index 12 minutes of audio, C next to Rust, from
// olaf-rs's benchmarks. The figure shows them relative to C, so its lane is the same in every step.
// The post states the same three ratios with their sources.
type Step = { id: string, label: string, c: number, rust: number, cores: number, note: string }
export const RACE: Step[] = [
  { id: 'port', label: 'Port it', c: 334, rust: 338, cores: 1, note: 'The same work takes the same time in either language.' },
  { id: 'work', label: 'Remove work', c: 379, rust: 214, cores: 1, note: 'No copies, scans that stop early, cached lookups.' },
  { id: 'cores', label: 'Use 4 cores', c: 379, rust: 60, cores: 4, note: 'Four recordings at a time, and one thread writes the index in order.' },
]
export const raceRatio = ({ c, rust }: Step) => `${(rust / c).toFixed(2)}×`
const LANE_TIME = { c: () => '1.00×', rust: raceRatio }
const raceTimes = (r: Step) => `${raceRatio(r)} C’s time.`
const raceStop = (r: Step, i: number) => `<button type="button" data-mode="${r.id}" data-c="${LANE_TIME.c()}" data-rust="${LANE_TIME.rust(r)}" data-cores="${r.cores}" data-times="${raceTimes(r)}" data-note="${r.note}" aria-pressed="${i === 0}" style="--at:${i / (RACE.length - 1)}"><span>${r.label}</span></button>`
const raceLane = (id: keyof typeof LANE_TIME, name: string) => `<div class="race-lane" data-lane="${id}"><span class="race-name">${name}</span><span class="race-time">${LANE_TIME[id](RACE[0])}</span><span class="race-track" aria-hidden="true">${'<span class="race-core"><span class="race-run"></span></span>'.repeat(id === 'rust' ? 4 : 1)}</span></div>`

// The puzzle in the friction post's figure: a made-up graph from the question (the first node) to the
// answer (the last one), as [x, y] and pairs of nodes. Its steps are a real breadth-first search.
type Point = [number, number]
export const MAZE: { nodes: Point[]; edges: Point[] } = {
  nodes: [[30, 130], [110, 75], [120, 135], [105, 210], [190, 60], [200, 115], [195, 175], [185, 235], [275, 70], [285, 135], [270, 205], [355, 60], [360, 110], [350, 180], [355, 235], [450, 130]],
  edges: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6], [3, 7], [4, 8], [5, 8], [5, 9], [6, 9], [6, 10], [7, 10], [8, 11], [8, 12], [9, 12], [9, 13], [10, 13], [10, 14], [12, 15]],
}

/** How many steps a breadth-first search from the first node needs to reach each node. */
export function searchSteps({ nodes, edges }: { nodes: unknown[]; edges: Point[] }) {
  const steps = nodes.map((_, i) => (i === 0 ? 0 : Infinity))
  const queue = [0]
  for (const at of queue) {
    for (const edge of edges.filter((e) => e.includes(at))) {
      const next = edge[0] === at ? edge[1] : edge[0]
      if (steps[next] === Infinity) { steps[next] = steps[at] + 1; queue.push(next) }
    }
  }
  return steps
}

/** The nodes on a shortest way from the first node to the last, walking back one step at a time. */
export function mazeRoute(maze: typeof MAZE) {
  const steps = searchSteps(maze)
  const route = [maze.nodes.length - 1]
  while (route[0] !== 0) {
    const [at] = route
    const back = maze.edges.find((e) => e.includes(at) && e.some((n) => steps[n] === steps[at] - 1)) ?? [0, 0]
    route.unshift(back[0] === at ? back[1] : back[0])
  }
  return route
}

function mazeSvg() {
  const steps = searchSteps(MAZE)
  const route = mazeRoute(MAZE)
  const onRoute = (e: Point) => (Math.abs(route.indexOf(e[0]) - route.indexOf(e[1])) === 1 && e.every((n) => route.includes(n)) ? ' on-route' : '')
  const last = MAZE.nodes.length - 1
  const line = ([a, b]: Point) => `<path class="maze-edge${onRoute([a, b])}" data-step="${Math.max(steps[a], steps[b])}" d="M${MAZE.nodes[a].join(' ')}L${MAZE.nodes[b].join(' ')}"/>`
  const kind = (i: number) => ({ 0: ' maze-start', [last]: ' maze-goal' } as Record<number, string>)[i] ?? ''
  const dot = ([x, y]: Point, i: number) => `<circle class="maze-node${kind(i)}" data-step="${steps[i]}" cx="${x}" cy="${y}" r="${kind(i) ? 17 : 10}"/>`
  return `<svg viewBox="0 -35 480 295" aria-hidden="true">${MAZE.edges.map(line).join('')}<path class="maze-short" pathLength="1" d="M30 113C130 -70 350 -70 450 113"/>${MAZE.nodes.map(dot).join('')}<path class="maze-mark" d="M26 126a5 5 0 1 1 6.5 4.8q-2.5 1-2.5 3.7M30 139v.1"/><path class="maze-mark maze-tick" d="M442.5 130.5l5 5 10-11"/></svg>`
}

// Who presses Pay in the Doubletake post's figure, and whether it works in the old and the new shop.
// The post has both versions and the test (posts/doubletake/demo/).
export const PAY = [
  { who: 'The test', old: '✓ Passed', new: '✓ Passed' },
  { who: 'You', old: '✓ Can pay', new: '✕ Can’t pay' },
]
const payRow = (p: typeof PAY[number]) => `<p class="pay-row"><span>${p.who}</span> <b data-old="${p.old}" data-new="${p.new}">${p.new}</b></p>`

export const ORDERS = [YOURS, YOURS - 1, YOURS - 2].map((id) => {
  const order = findOrder(id)
  return { id: String(id), Tea: order?.tea ?? '', Name: order?.name ?? '', Address: order?.address ?? '' }
})
const SHOWN = 1
const roll = (texts: string[], kind = 'roll') => `<span class="${kind}">${texts.map((text, i) => `<span style="--i:${i}" aria-hidden="${i !== SHOWN}">${text}</span>`).join('')}</span>`
const orderLine = (label: 'Tea' | 'Name' | 'Address') => `<p class="order-line"><span>${label}</span> <b>${roll(ORDERS.map((o) => o[label]))}</b></p>`
const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`
const badge = (path: string) => icon(`<circle cx="12" cy="12" r="12"/><path d="${path}"/>`)
const orderResult = (_: unknown, i: number) => (i === 0 ? `${badge('M7 12.5l3.5 3.5 6.5-7.5')}It works` : `${badge('M8 8l8 8M16 8l-8 8')}That’s somebody else’s order`)
const agent = icon('<rect x="4" y="8" width="16" height="12" rx="4"/><path d="M12 8V4M9 13v2M15 13v2M1.5 13v3M22.5 13v3"/>')
const turnButton = (label: string, step: number, path: string) => `<button type="button" data-step="${step}" aria-label="${label}">${icon(`<path d="${path}"/>`)}</button>`

const GATE_NOTES = {
  hand: 'You read every line yourself. The queue grows, and bugs still get through.',
  checks: 'The checks send the broken ones back. You only decide whether it’s what you want.',
}
// A post's key idea, drawn live (`figure:` in its frontmatter, listed in HOME_FIGURES in
// posts.ts). Each returns the figure and the script that draws it.
export const homeFigures: Record<string, (p: { slug: string }) => string> = {
  gate: (p) => `<figure class="gate-fig" aria-labelledby="gate-cap-${p.slug}">
<div class="gate-road" role="group" aria-label="Who decides what merges"><canvas aria-hidden="true"></canvas><button type="button" data-mode="checks" data-note="${GATE_NOTES.checks}" aria-pressed="false"><i aria-hidden="true">${icon('<path class="on" d="M6.5 12.5l4 4 7.5-8.5"/><path class="off" d="M12 6v12M6 12h12"/>')}</i>Checks first</button><button type="button" data-mode="hand" data-note="${GATE_NOTES.hand}" aria-pressed="true"><i aria-hidden="true">${icon('<circle cx="12" cy="8.5" r="3.5"/><path d="M5.5 19c0-4 3-6 6.5-6s6.5 2 6.5 6"/>')}</i>Only you</button></div>
<p class="gate-counts"><span><b data-count="merged">0</b> merged</span><span class="bad"><b data-count="bugs">0</b> bugs in main</span></p>
<figcaption id="gate-cap-${p.slug}">${GATE_NOTES.hand}</figcaption>
</figure>
<script>${browserScript('hero.ts')}</script>`,
  race: (p) => `<figure class="race-fig" data-cores="1" aria-labelledby="race-cap-${p.slug}">
<figcaption id="race-cap-${p.slug}">How long C and Rust take to index 12 minutes of audio. C is always 1×, and lower is faster.</figcaption>
${raceLane('c', 'C, the original')}
${raceLane('rust', 'Rust')}
<div class="race-rail" role="group" aria-label="What changed in the Rust version"><i class="race-knob" aria-hidden="true"></i>${RACE.map(raceStop).join('')}</div>
<p class="race-result is-in"><b>${raceTimes(RACE[0])}</b> ${RACE[0].note}</p>
</figure>
<script>${browserScript('race.ts')}</script>`,
  maze: (p) => `<figure class="maze-fig" data-mode="ask" aria-labelledby="maze-cap-${p.slug}">
<div class="fig-modes" role="group" aria-label="How you get to the answer"><button type="button" data-mode="ask" data-note="You have the answer, but you don’t know how to get there." aria-pressed="true">Ask AI</button><button type="button" data-mode="work" data-note="You have the same answer, and you know the way, dead ends included." aria-pressed="false">Work it out</button></div>
${mazeSvg()}
<p class="maze-result">You have the answer, but you don’t know how to get there.</p>
<figcaption id="maze-cap-${p.slug}">One puzzle, two ways to get the answer. An example, not the puzzle from the post.</figcaption>
</figure>
<script>${browserScript('maze.ts')}</script>`,
  pay: (p) => `<figure class="pay-fig" data-shown="new" aria-labelledby="pay-cap-${p.slug}">
<figcaption id="pay-cap-${p.slug}">Somebody added a glow to the shop. With the glow on, you can’t pay any more, but the test still passes.</figcaption>
<div class="pay-shop"><div class="pay-page"><p class="pay-title">Your basket</p><p class="pay-tea"><span>Sencha, 100 g</span><span>€9</span></p><p class="pay-tea"><span>Assam, 100 g</span><span>€8</span></p><button type="button" class="pay-button">Pay €17</button><p class="pay-thanks" aria-live="polite"></p></div><div class="pay-glow"><button type="button" data-mode="old">Pull this glow off</button></div><span class="pay-press" aria-hidden="true"></span></div>
${PAY.map(payRow).join('\n')}
</figure>
<script>${browserScript('versions.ts')}</script>`,
  order: () => `<figure class="order-fig" data-at="${SHOWN}" style="--at:${SHOWN}" aria-label="An order page that shows any order you ask for">
<div class="order-pull">${agent}<p><b>Add an order page</b><span>By an agent. Nobody read the code.</span></p></div>
<div class="order-page" aria-atomic="true">
<div class="order-id">
<p><span>Order ID</span> <b role="img" aria-label="${ORDERS[SHOWN].id}">#${ORDERS[0].id.slice(0, -1)}${roll(ORDERS.map((o) => o.id.slice(-1)), 'roll wheel')}</b></p>
<div class="order-turn" role="group" aria-label="Change the order ID">${turnButton('One ID higher', -1, 'M5 15.5l7-7 7 7')}${turnButton('One ID lower', 1, 'M5 8.5l7 7 7-7')}</div>
</div>
${(['Tea', 'Name', 'Address'] as const).map(orderLine).join('\n')}
<p class="order-result">${roll(ORDERS.map(orderResult))}</p>
</div>
</figure>
<script>${browserScript('dial.ts')}</script>`,
}

type Listed = Pick<Post, 'slug' | 'title' | 'summary' | 'date' | 'draft' | 'figure'>

// A draft shows on preview builds only, and says so wherever it's listed.
export const DRAFT_TAG = '<span class="draft-tag">Draft</span>'
const draftTag = (p: Listed) => (p.draft ? ` ${DRAFT_TAG}` : '')

// A post in a plain list (earlier posts, a series): title, summary and date. Its series, slides and
// AI label are on the post itself.
export const postRow = (p: Listed) => `<li><a href="/posts/${p.slug}/"><span class="name">${esc(p.title)}</span><span class="sub">${esc(p.summary)}</span><span class="when"><time datetime="${p.date}">${longDate(p.date)}</time>${draftTag(p)}</span></a></li>`

// One of the latest posts: date, title, summary, one button, and the figure beside it when the post
// has one. The newest one is in the band, where the date line says it's the latest and no heading
// stands above it, so its title is an h2.
export function ideaRow(p: Listed, newest = false) {
  const heading = newest ? 'h2' : 'h3'
  const fig = homeFigures[p.figure ?? '']?.(p) ?? ''
  return `<article class="${fig ? 'idea has-fig' : 'idea'}">
<div class="idea-text">
<p class="when">${newest ? 'Latest post, ' : ''}<time datetime="${p.date}">${longDate(p.date)}</time>${draftTag(p)}</p>
<${heading}><a href="/posts/${p.slug}/">${esc(p.title)}</a></${heading}>
<p class="sub">${esc(p.summary)}</p>
<div class="actions"><a class="button fill" href="/posts/${p.slug}/">Read the post</a></div>
</div>
${fig}</article>`
}

type Contact = { label: string; url: string }

export function afterPost(posts: Listed[], slug: string, contact: Contact) {
  const at = posts.findIndex((p) => p.slug === slug)
  const more = [...posts.slice(at + 1), ...posts.slice(0, at)].slice(0, 2)
  return `<section class="after" aria-label="After this post">
<p>Questions, or something I got wrong? Tell me on <a href="${esc(contact.url)}">${esc(contact.label)}</a>.</p>
${more.length ? `<h2>Read another one</h2>
<div class="after-more">${more.map((p) => `<a href="/posts/${p.slug}/"><b>${esc(p.title)}</b><span>${esc(p.summary)}</span></a>`).join('')}</div>` : ''}
</section>`
}

export function homeParts(posts: Listed[], config: Pick<SiteConfig, 'hero'>) {
  const [newest, ...more] = posts
  return {
    band: `<section class="hero" aria-labelledby="hero-title">
<div class="hero-text">
<h1 id="hero-title">${esc(config.hero.title)}</h1>
<p class="lead">${esc(config.hero.lead)}</p>
</div>
${newest ? ideaRow(newest, true) : '<p class="under">The first post is on its way.</p>'}
</section>`,
    featured: more.length ? `<section class="latest" aria-labelledby="more">
<h2 id="more">More posts</h2>
${more.map((p) => ideaRow(p)).join('\n')}
</section>` : '',
  }
}
