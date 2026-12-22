// Wait until a host serves exactly this build. After an upload Cloudflare Pages answers with a mix
// of old and new files for a while, and a comparison made then misses changed pages.
//   node wait-served.ts <dist-dir> <url>
// Exits 1 when files still differ after 5 minutes. Tested in test/wait-served.test.ts.
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { stripInjected } from './same-page.mjs'

const PARALLEL = 8
// Pages reads these itself and never serves them
const CONFIG = new Set(['_headers', '_redirects', '_routes.json'])

/** The address a built file is served at: Pages drops index.html, and shows 404.html for any unknown path. */
export function servedAt(file: string): string {
  if (file === '404.html') return '/no-such-page'
  return encodeURI(`/${file.replace(/(^|\/)index\.html$/, '$1')}`)
}

export function builtFiles(dist: string): string[] {
  return readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !CONFIG.has(e.name))
    .map((e) => join(e.parentPath, e.name).slice(dist.length + 1).split(sep).join('/'))
    .sort()
}

async function serves(dist: string, url: string, file: string): Promise<boolean> {
  try {
    const res = await fetch(url + servedAt(file), { cache: 'no-store' })
    if (file.endsWith('.html')) return stripInjected(await res.text()) === readFileSync(join(dist, file), 'utf8')
    return Buffer.from(await res.arrayBuffer()).equals(readFileSync(join(dist, file)))
  } catch {
    return false
  }
}

/** The built files that the host doesn't serve as built. */
export async function differing(dist: string, url: string): Promise<string[]> {
  const queue = builtFiles(dist)
  const wrong: string[] = []
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
      if (!(await serves(dist, url, file))) wrong.push(file)
    }
  }))
  return wrong.sort()
}

/** Empty once every file matched `rounds` times in a row, since one good round can be luck. Else what still differs. */
export async function waitServed(dist: string, url: string, { rounds = 3, pause = 5000, limit = 300_000 } = {}): Promise<string[]> {
  const end = Date.now() + limit
  for (let good = 0; ;) {
    const wrong = await differing(dist, url)
    good = wrong.length ? 0 : good + 1
    if (good === rounds) return []
    if (Date.now() + pause > end) return wrong.length ? wrong : ['(the files match, but not for long enough)']
    await new Promise((done) => setTimeout(done, pause))
  }
}

if (import.meta.main) {
  const [dist, url] = process.argv.slice(2)
  console.log(`Waiting until ${url} serves this build everywhere`)
  const wrong = await waitServed(resolve(dist), url)
  if (wrong.length) {
    console.error(`${url} doesn't serve this build after 5 minutes. Still different:\n${wrong.slice(0, 10).join('\n')}`)
    process.exit(1)
  }
}
