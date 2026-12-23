// The home page: the hook and the latest post in the indigo band, then the two before it on the
// cream page, each with its key idea. Kept out of site.ts so the tests can call it (site.ts builds the whole site
// when imported).
import { browserScript } from './browser-script.ts'
import type { Post, SiteConfig } from './posts.ts'
import { esc, longDate } from './sources-list.ts'

// How many posts the home page shows with their key idea. Older ones go in a plain list.
export const LATEST = 3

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
const raceButton = (r: Step, i: number) => `<button type="button" data-mode="${r.id}" data-c="${LANE_TIME.c()}" data-rust="${LANE_TIME.rust(r)}" data-cores="${r.cores}" data-times="${raceTimes(r)}" data-note="${r.note}" aria-pressed="${i === 0}">${r.label}</button>`
const raceLane = (id: keyof typeof LANE_TIME, name: string) => `<div class="race-lane" data-lane="${id}"><span class="race-name">${name}</span><span class="race-time">${LANE_TIME[id](RACE[0])}</span><span class="race-track" aria-hidden="true">${'<span class="race-core"><span class="race-run"></span></span>'.repeat(id === 'rust' ? 4 : 1)}</span></div>`

// The two checks in the Doubletake post's figure, from cashil.dev's pull requests 2 and 26: what the
// old version of the site showed, and what that says about the green tick on the new one.
export const TAKES = [
  { check: 'My university is on the education page', old: '✓', verdict: 'Proves nothing: it was already there', counts: false },
  { check: 'A click on my master’s opens that page', old: '✕', verdict: 'Shows the change', counts: true },
]
const takeRow = (t: typeof TAKES[number]) => `<div class="take" data-counts="${t.counts}">
<p class="take-check">${t.check}</p>
<p class="take-side"><span>Old version</span> <b class="take-mark old" data-new="?" data-both="${t.old}">${t.old}</b></p>
<p class="take-side"><span>New version</span> <b class="take-mark">✓</b></p>
<p class="take-verdict" data-new="Pass" data-both="${t.verdict}">${t.verdict}</p>
</div>`

// A post's key idea, drawn live (`figure:` in its frontmatter, listed in HOME_FIGURES in
// posts.ts). Each returns the figure and the script that draws it.
export const homeFigures: Record<string, (p: { slug: string }) => string> = {
  gate: (p) => `<figure class="gate-fig" aria-labelledby="gate-cap-${p.slug}">
<div class="fig-modes" role="group" aria-label="Who decides what merges"><button type="button" data-mode="hand" aria-pressed="true">You review every PR</button><button type="button" data-mode="checks" aria-pressed="false">Checks go first</button></div>
<canvas aria-hidden="true"></canvas>
<p class="gate-counts"><span><b data-count="merged">0</b> merged</span><span><b data-count="back">0</b> sent back</span><span class="bad"><b data-count="bugs">0</b> bugs in main</span></p>
<figcaption id="gate-cap-${p.slug}">AI agents open pull requests faster than anyone can read them. Let the checks go first and bounce the broken ones, so you only see green pull requests and decide one thing: is this what we want?</figcaption>
</figure>
<script>${browserScript('hero.ts')}</script>`,
  race: (p) => `<figure class="race-fig" data-cores="1" aria-labelledby="race-cap-${p.slug}">
<div class="fig-modes" role="group" aria-label="What changed in the Rust version">${RACE.map(raceButton).join('')}</div>
${raceLane('c', 'C, the original')}
${raceLane('rust', 'Rust')}
<p class="race-result is-in"><b>${raceTimes(RACE[0])}</b> ${RACE[0].note}</p>
<figcaption id="race-cap-${p.slug}">Time to index 12 minutes of audio, relative to C.</figcaption>
</figure>
<script>${browserScript('race.ts')}</script>`,
  takes: (p) => `<figure class="takes-fig" data-shown="both" aria-labelledby="takes-cap-${p.slug}">
<div class="fig-modes" role="group" aria-label="Which versions a check runs on"><button type="button" data-mode="new" aria-pressed="false">Only the new version</button><button type="button" data-mode="both" aria-pressed="true">The old one too</button></div>
${TAKES.map(takeRow).join('\n')}
<figcaption id="takes-cap-${p.slug}">A check only counts when it fails on the old version and passes on the new one.</figcaption>
</figure>
<script>${browserScript('takes.ts')}</script>`,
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

// The band with the newest post, and the posts after it. `older` is what's left for the "Earlier
// posts" list.
export function homeParts(posts: Listed[], config: Pick<SiteConfig, 'hero'>) {
  const [newest, ...more] = posts.slice(0, LATEST)
  return {
    older: posts.slice(LATEST),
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
