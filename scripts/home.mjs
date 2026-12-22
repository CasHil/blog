// The home page: the hook in the indigo band, then the latest posts on the cream page, each with
// its key idea. Kept out of site.mjs so the tests can call it (site.mjs builds the whole site
// when imported).
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { join } from 'node:path'
import { root } from './posts.mjs'
import { esc, longDate } from './sources-list.mjs'

// How many posts the home page shows with their key idea. Older ones go in a plain list.
export const LATEST = 3

// The race in the Olaf post's figure: milliseconds to index 12 minutes of audio, C next to Rust, from
// olaf-rs's benchmarks. The figure shows them relative to C, so its lane is the same in every step.
// The post states the same three ratios with their sources.
export const RACE = [
  { id: 'port', label: 'Port it', c: 334, rust: 338, cores: 1, note: 'The same work takes the same time in either language.' },
  { id: 'work', label: 'Remove work', c: 379, rust: 214, cores: 1, note: 'No copies, scans that stop early, cached lookups.' },
  { id: 'cores', label: 'Use 4 cores', c: 379, rust: 60, cores: 4, note: 'Four recordings at a time, and one thread writes the index in order.' },
]
export const raceRatio = ({ c, rust }) => `${(rust / c).toFixed(2)}×`
const LANE_TIME = { c: () => '1.00×', rust: raceRatio }
const raceTimes = (r) => `${raceRatio(r)} C’s time.`
const raceButton = (r, i) => `<button type="button" data-mode="${r.id}" data-c="${LANE_TIME.c(r)}" data-rust="${LANE_TIME.rust(r)}" data-cores="${r.cores}" data-times="${raceTimes(r)}" data-note="${r.note}" aria-pressed="${i === 0}">${r.label}</button>`
const raceLane = (id, name) => `<div class="race-lane" data-lane="${id}"><span class="race-name">${name}</span><span class="race-time">${LANE_TIME[id](RACE[0])}</span><span class="race-track" aria-hidden="true">${'<span class="race-core"><span class="race-run"></span></span>'.repeat(id === 'rust' ? 4 : 1)}</span></div>`

// The puzzle in the friction post's figure: a made-up graph from the question (the first node) to the
// answer (the last one), as [x, y] and pairs of nodes. Its steps are a real breadth-first search.
export const MAZE = {
  nodes: [[30, 130], [110, 75], [120, 135], [105, 210], [190, 60], [200, 115], [195, 175], [185, 235], [275, 70], [285, 135], [270, 205], [355, 60], [360, 110], [350, 180], [355, 235], [450, 130]],
  edges: [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 5], [2, 6], [3, 6], [3, 7], [4, 8], [5, 8], [5, 9], [6, 9], [6, 10], [7, 10], [8, 11], [8, 12], [9, 12], [9, 13], [10, 13], [10, 14], [12, 15]],
}

/** How many steps a breadth-first search from the first node needs to reach each node. */
export function searchSteps({ nodes, edges }) {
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

function mazeSvg() {
  const steps = searchSteps(MAZE)
  const last = MAZE.nodes.length - 1
  const line = ([a, b]) => `<path class="maze-edge" data-step="${Math.max(steps[a], steps[b])}" d="M${MAZE.nodes[a].join(' ')}L${MAZE.nodes[b].join(' ')}"/>`
  const kind = (i) => ({ 0: ' maze-start', [last]: ' maze-goal' })[i] ?? ''
  const dot = ([x, y], i) => `<circle class="maze-node${kind(i)}" data-step="${steps[i]}" cx="${x}" cy="${y}" r="${kind(i) ? 17 : 10}"/>`
  return `<svg viewBox="0 -35 480 295" aria-hidden="true">${MAZE.edges.map(line).join('')}<path class="maze-short" pathLength="1" d="M30 113C130 -70 350 -70 450 113"/>${MAZE.nodes.map(dot).join('')}<path class="maze-mark" d="M26 126a5 5 0 1 1 6.5 4.8q-2.5 1-2.5 3.7M30 139v.1"/><path class="maze-mark maze-tick" d="M442.5 130.5l5 5 10-11"/></svg>`
}

// A post's key idea, drawn live (`figure:` in its frontmatter, listed in HOME_FIGURES in
// posts.mjs). Each returns the figure and the script that draws it.
export const homeFigures = {
  gate: (p) => `<figure class="gate-fig" aria-labelledby="gate-cap-${p.slug}">
<div class="fig-modes" role="group" aria-label="Who decides what merges"><button type="button" data-mode="hand" aria-pressed="true">You review every PR</button><button type="button" data-mode="checks" aria-pressed="false">Checks go first</button></div>
<canvas aria-hidden="true"></canvas>
<p class="gate-counts"><span><b data-count="merged">0</b> merged</span><span><b data-count="back">0</b> sent back</span><span class="bad"><b data-count="bugs">0</b> bugs in main</span></p>
<figcaption id="gate-cap-${p.slug}">AI agents open pull requests faster than anyone can read them. Let the checks go first and bounce the broken ones, so you only see green pull requests and decide one thing: is this what we want?</figcaption>
</figure>
<script>${readFileSync(join(root, 'scripts', 'hero.js'))}</script>`,
  race: (p) => `<figure class="race-fig" data-cores="1" aria-labelledby="race-cap-${p.slug}">
<div class="fig-modes" role="group" aria-label="What changed in the Rust version">${RACE.map(raceButton).join('')}</div>
${raceLane('c', 'C, the original')}
${raceLane('rust', 'Rust')}
<p class="race-result is-in"><b>${raceTimes(RACE[0])}</b> ${RACE[0].note}</p>
<figcaption id="race-cap-${p.slug}">Time to index 12 minutes of audio, relative to C.</figcaption>
</figure>
<script>${stripTypeScriptTypes(readFileSync(join(root, 'scripts', 'race.ts'), 'utf8'))}</script>`,
  maze: (p) => `<figure class="maze-fig" data-mode="ask" aria-labelledby="maze-cap-${p.slug}">
<div class="fig-modes" role="group" aria-label="How you get to the answer"><button type="button" data-mode="ask" data-note="You have the answer." aria-pressed="true">Ask for the answer</button><button type="button" data-mode="work" data-note="You have the same answer, and everything you found on the way." aria-pressed="false">Work it out</button></div>
${mazeSvg()}
<p class="maze-result">You have the answer.</p>
<figcaption id="maze-cap-${p.slug}">The same puzzle, solved two ways. An illustration.</figcaption>
</figure>
<script>${stripTypeScriptTypes(readFileSync(join(root, 'scripts', 'maze.ts'), 'utf8'))}</script>`,
}

// A draft shows on preview builds only, and says so wherever it's listed.
export const DRAFT_TAG = '<span class="draft-tag">Draft</span>'
const draftTag = (p) => (p.draft ? ` ${DRAFT_TAG}` : '')

// A post in a plain list (earlier posts, a series): title, summary and date. Its series, slides and
// AI label are on the post itself.
export const postRow = (p) => `<li><a href="/posts/${p.slug}/"><span class="name">${esc(p.title)}</span><span class="sub">${esc(p.summary)}</span><span class="when"><time datetime="${p.date}">${longDate(p.date)}</time>${draftTag(p)}</span></a></li>`

// One of the latest posts: date, title, summary, one button, and the figure beside it when the post
// has one.
export function ideaRow(p) {
  const fig = homeFigures[p.figure]?.(p) ?? ''
  return `<article class="${fig ? 'idea has-fig' : 'idea'}">
<div class="idea-text">
<p class="when"><time datetime="${p.date}">${longDate(p.date)}</time>${draftTag(p)}</p>
<h3><a href="/posts/${p.slug}/">${esc(p.title)}</a></h3>
<p class="sub">${esc(p.summary)}</p>
<div class="actions"><a class="button fill" href="/posts/${p.slug}/">Read the post</a></div>
</div>
${fig}</article>`
}

// The band and the latest posts. `older` is what's left for the "Earlier posts" list.
export function homeParts(posts, config) {
  const latest = posts.slice(0, LATEST)
  const label = latest.length > 1 ? 'Latest posts' : 'Latest post'
  return {
    older: posts.slice(LATEST),
    band: `<section class="hero" aria-labelledby="hero-title">
<div class="hero-text">
<h1 id="hero-title">${esc(config.hero.title)}</h1>
<p class="lead">${esc(config.hero.lead)}</p>
</div>
</section>`,
    featured: latest.length ? `<section class="latest" aria-labelledby="latest">
<h2 id="latest">${label}</h2>
${latest.map((p) => ideaRow(p)).join('\n')}
</section>` : '<p class="under">The first post is on its way.</p>',
  }
}
