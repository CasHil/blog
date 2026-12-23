import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readdirSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { ADDON, DECK_FILES, DECK_INPUTS, FAVICON, PUBLIC_HEADMATTER, publicHeadmatter, publicSlides } from '../scripts/deck-public.ts'
import { root } from '../scripts/posts.ts'

const deck = '---\ntheme: ../../theme\ntitle: How to go faster\ntitleTemplate: "%s - Slidev"\ndrawings:\n  persist: true\naddons:\n  - other\nlayout: cover\n---\n\n# Hello\n'

test('the public deck takes the post title, the addon and drops Slidev defaults', () => {
  const out = publicHeadmatter(deck, 'The brakes were the accelerator', '../../scripts/deck')
  const head = out.split('\n---\n')[0]
  assert.equal(head, `---\ntheme: ../../theme\nlayout: cover\ntitle: "The brakes were the accelerator"\n${PUBLIC_HEADMATTER.join('\n')}\naddons:\n  - "../../scripts/deck"`)
  assert.ok(out.endsWith('\n---\n\n# Hello\n'))
})

test('the public settings: own title template and favicon, no pen, recorder, menu or exporter', () => {
  assert.deepEqual(PUBLIC_HEADMATTER, ["titleTemplate: '%s'", `favicon: ${FAVICON}`, 'drawings:', '  enabled: false', 'record: false', 'contextMenu: false', 'browserExporter: false', 'download: false', 'info: false'])
})

test('the favicon is the site\'s, inlined', () => {
  assert.equal(FAVICON, `data:image/png;base64,${readFileSync(join(root, 'scripts', 'deck', 'favicon.png')).toString('base64')}`)
  assert.ok(FAVICON.length > 1000)
})

test('the addon is scripts/deck, with its styles and setup', () => {
  assert.equal(ADDON, join(root, 'scripts', 'deck'))
  for (const f of ['package.json', 'styles/index.css', 'setup/main.ts']) assert.ok(existsSync(join(ADDON, f)), f)
})

test('a deck without frontmatter at its very start is refused', () => {
  assert.throws(() => publicHeadmatter('# No frontmatter\n', 'T', 'a'), /must start with a frontmatter block/)
  assert.throws(() => publicHeadmatter('# Late\n---\nlayout: cover\n---\n', 'T', 'a'), /must start with a frontmatter block/)
})

test('lines before the first key and nested lines of kept keys stay', () => {
  const out = publicHeadmatter('---\n# a comment\nfonts:\n  sans: Figtree\ntitle: Old\n---\nbody\n', 'New', 'a')
  assert.equal(out, `---\n# a comment\nfonts:\n  sans: Figtree\ntitle: "New"\n${PUBLIC_HEADMATTER.join('\n')}\naddons:\n  - "a"\n---\nbody\n`)
})

test('a title with a colon stays one YAML string', () => {
  assert.match(publicHeadmatter('---\nlayout: cover\n---\n', 'Rust: faster?', 'a'), /\ntitle: "Rust: faster\?"\n/)
})

test('public slides lose their speaker notes, point at the addon and gain the sources slide', () => {
  const dir = mkdtempSync(join(tmpdir(), 'deck-'))
  try {
    mkdirSync(join(dir, 'p'))
    writeFileSync(join(dir, 'p', 'slides.md'), '---\nlayout: cover\n---\n\n# A\n\n<!--\nsecret note\n-->\n\n---\n\n# B\n')
    const out = publicSlides({ map: join(dir, 'p'), title: 'T' })
    assert.equal(out, `---\nlayout: cover\ntitle: "T"\n${PUBLIC_HEADMATTER.join('\n')}\naddons:\n  - ${JSON.stringify(ADDON)}\n---\n\n# A\n\n\n---\n\n# B\n\n---\nlayout: statement\n---\n\n# Every claim on these slides has a source\n\nThe post lists them all, at blog.cashil.dev\n`)
    assert.ok(out.endsWith('\n\n---\nlayout: statement\n---\n\n# Every claim on these slides has a source\n\nThe post lists them all, at blog.cashil.dev\n'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the addon keeps the nav under the slide, and out of the post\'s frame', () => {
  const css = readFileSync(join(ADDON, 'styles', 'index.css'), 'utf8')
  assert.match(css, /html:not\(\.in-frame\) #slide-container \{ padding-bottom: 48px; \}/)
  assert.match(css, /html\.in-frame #slide-container > \.absolute\.bottom-0\.left-0 \{ display: none !important; \}/)
  assert.match(readFileSync(join(ADDON, 'setup', 'main.ts'), 'utf8'), /classList\.add\('in-frame'\)/)
})

test('the deck hash covers this module and every file of the addon', () => {
  const addon = (dir: string): string[] => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? addon(join(dir, e.name)) : [join(dir, e.name)]))
  assert.deepEqual(DECK_FILES.toSorted(), ['scripts/site-deck.mjs', 'scripts/deck-public.ts', 'scripts/deck-page.ts', ...addon('scripts/deck')].toSorted())
  assert.match(DECK_INPUTS, /^[0-9a-f]{64}$/)
  const again = createHash('sha256')
  for (const f of DECK_FILES) again.update(f).update(readFileSync(join(root, f)))
  assert.equal(DECK_INPUTS, again.digest('hex'))
})
