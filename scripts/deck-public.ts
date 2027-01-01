// The public version of a post's deck, as scripts/site.ts builds it for /slides/<slug>/.
// Slidev's defaults are for a speaker on their own laptop: a tab title that ends in " - Slidev",
// its logo as the favicon (loaded from a CDN), and pen, recording and sync tools in the nav.
// A reader gets the post's own title, the site's favicon, and a nav with only what moves through
// the deck (the addon in scripts/deck/: its styles and its setup).
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, type Post, type SiteConfig } from './posts.ts'

export const ADDON = join(root, 'scripts', 'deck')
const config: SiteConfig = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'))

// The favicon is inlined, so the deck asks no host for it (an addon's public files end up under
// a path of their own).
export const FAVICON = `data:image/png;base64,${readFileSync(join(ADDON, 'favicon.png')).toString('base64')}`

// Headmatter every public deck gets, over whatever slides.md says.
export const PUBLIC_HEADMATTER = [
  "titleTemplate: '%s'",
  `favicon: ${FAVICON}`,
  'drawings:',
  '  enabled: false',
  'record: false',
  'contextMenu: false',
  'browserExporter: false',
  'download: false',
  'info: false',
]

const KEYS = new Set(['title', 'addons', ...PUBLIC_HEADMATTER.map((l) => l.split(':')[0])])

// The deck's first frontmatter, with the title of the post, the public settings and the addon
// (an absolute path: Slidev resolves a relative one from the folder above the deck's).
// A key the public deck sets is dropped from the author's lines, so YAML never sees it twice.
export function publicHeadmatter(text: string, title: string, addon: string) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!m) throw new Error('slides.md must start with a frontmatter block (---)')
  const own: string[] = []
  let skipping = false
  for (const line of m[1].split('\n')) {
    const key = line.match(/^(\w+):/)?.[1]
    if (key) skipping = KEYS.has(key)
    if (!skipping) own.push(line)
  }
  const lines = [...own, `title: ${JSON.stringify(title)}`, ...PUBLIC_HEADMATTER, 'addons:', `  - ${JSON.stringify(addon)}`]
  return `---\n${lines.join('\n')}\n---\n${text.slice(m[0].length)}`
}

// A post's slides as the site publishes them: speaker notes left out (they were written for the
// room; the post is the written version), the public headmatter, and a last slide that points to
// the post's sources.
export function publicSlides(post: Pick<Post, 'map' | 'title'>) {
  const bare = readFileSync(join(post.map, 'slides.md'), 'utf8').replace(/\n<!--[\s\S]*?-->\n/g, '\n')
  return `${publicHeadmatter(bare, post.title, ADDON).trimEnd()}\n\n---\nlayout: statement\n---\n\n# Every claim on these slides has a source\n\nThe post lists them all, at ${new URL(config.domain).host}\n`
}

// What a cached deck depends on besides its post and the theme: the build script, this file, the
// rewrite of the built index.html (deck-page.ts) and the addon. A change to any of them rebuilds
// every deck (scripts/site.ts hashes it with them).
export const DECK_FILES = ['scripts/site-deck.ts', 'scripts/deck-public.ts', 'scripts/deck-page.ts', 'scripts/deck/package.json', 'scripts/deck/styles/index.css', 'scripts/deck/styles/colours.css', 'scripts/deck/setup/main.ts', 'scripts/deck/favicon.png']
export const DECK_INPUTS = DECK_FILES.reduce((h, f) => h.update(f).update(readFileSync(join(root, f))), createHash('sha256')).digest('hex')

