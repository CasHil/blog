// Staging step shared by the blog's and informatica's deploy scripts:
//   stage()   uploads the checked build to the Pages branch `staging`, waits until every file
//             there is the new one (wait-served.ts), compares every page there with the live
//             site at its Pages address (site-compare.mjs) and records which commit is staged
//   promote() uploads that same build to production, only if it is the staged commit
// So nothing reaches production before its before/after list has been looked at.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { retrySyncOnce } from './retry.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const markerFor = (dist) => join(dist, '..', 'staged.json')

// One retry: an upload of 10,000 files sometimes drops its connection (EPIPE); files that
// already arrived are skipped the second time.
function deploy({ wrangler, dist, project, sha, label, branch }) {
  return retrySyncOnce(() => {
    const r = wrangler(['pages', 'deploy', dist, '--project-name', project, '--branch', branch,
      '--commit-hash', sha, '--commit-message', `${label} ${sha.slice(0, 7)}`, '--commit-dirty', 'false'])
    process.stdout.write(r.stdout ?? '')
    process.stderr.write(r.stderr ?? '')
    return r
  }, `uploading to ${branch}`)
}

// The live site at its own Pages address. The custom domain can answer a script with Cloudflare's
// bot check, depending on the network it runs from, and this address serves the same files.
export const productionOf = (stagingUrl) => stagingUrl.replace('https://staging.', 'https://')

export function stage({ wrangler, dist, project, sha, label, skip }) {
  const r = deploy({ wrangler, dist, project, sha, label, branch: 'staging' })
  if (r.status !== 0) return { ok: false, message: 'uploading to staging failed' }
  const url = `${r.stdout}${r.stderr}`.match(/https:\/\/staging\.[a-z0-9-]+\.pages\.dev/)?.[0]
  if (!url) return { ok: false, message: 'staging is up, but wrangler printed no staging URL to compare' }
  const served = spawnSync(process.execPath, [join(here, 'wait-served.ts'), dist, url], { stdio: 'inherit' })
  if (served.status !== 0) return { ok: false, message: 'staging never served one version, so nothing was compared: run the deploy again' }
  const compare = spawnSync(process.execPath, [join(here, 'site-compare.mjs'), dist, url, productionOf(url), ...(skip ? ['--skip', skip] : [])], { stdio: 'inherit' })
  if (compare.status !== 0) return { ok: false, message: 'the before/after comparison failed' }
  writeFileSync(markerFor(dist), `${JSON.stringify({ sha, url }, null, 2)}\n`)
  return { ok: true, url }
}

export function promote({ wrangler, dist, project, sha, label }) {
  const marker = markerFor(dist)
  const staged = existsSync(marker) ? JSON.parse(readFileSync(marker, 'utf8')) : null
  if (staged?.sha !== sha) {
    return { ok: false, message: `nothing staged for ${sha.slice(0, 7)} (staged: ${staged?.sha?.slice(0, 7) ?? 'none'}): deploy to staging first, look at the before/after, then --promote` }
  }
  const r = deploy({ wrangler, dist, project, sha, label, branch: 'main' })
  return r.status === 0 ? { ok: true } : { ok: false, message: 'uploading to production failed' }
}
