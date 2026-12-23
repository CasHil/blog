#!/usr/bin/env node
// Build the site from main and deploy it to Cloudflare Pages.
//   pnpm run deploy                     checks that you are on an up-to-date, clean main, builds
//                                       dist/site/ without drafts, uploads it to staging and lists
//                                       every page that looks different from the live site
//                                       (dist/changes/index.html: live next to staging)
//   pnpm run deploy --promote           puts that staged build live, once every page on the list
//                                       was meant to change
//   pnpm run deploy --preview            builds with drafts and deploys to a preview URL
//                                       (<hash>.<project>.pages.dev); any branch is allowed
//   pnpm run deploy --dry               build and check only, no upload
// Every build is checked before upload: no dead links and no slide overflow (lint/site-check.mjs).
// Needs `pnpm exec wrangler login` once on the machine (wrangler is a dev dependency). The Pages project name comes from site.json;
// the script creates the project when it doesn't exist yet. This is the fallback: every merge to
// main is published by .github/workflows/publish.yml.
import { spawnSync, type SpawnSyncOptions } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { promote, stage } from '../lint/staging.ts'
import { LINT, root, uncommitted, type SiteConfig } from './posts.ts'

const config: SiteConfig = JSON.parse(readFileSync(join(root, 'site.json'), 'utf8'))
const args = process.argv.slice(2)
const preview = args.includes('--preview')
const dry = args.includes('--dry')
const promoting = args.includes('--promote')
const win = process.platform === 'win32'

function run(cmd: string, cmdArgs: string[], options: SpawnSyncOptions = {}) {
  // Windows can only start pnpm.cmd through a shell.
  const r = spawnSync(win && cmd === 'pnpm' ? 'pnpm.cmd' : cmd, cmdArgs, { cwd: root, shell: win && cmd === 'pnpm', ...options, encoding: 'utf8' })
  if (r.error) throw r.error
  return r
}
const git = (...a: string[]) => run('git', a).stdout.trim()
function stop(message: string): never {
  console.error(message)
  process.exit(1)
}

const branch = git('rev-parse', '--abbrev-ref', 'HEAD')
const dirty = uncommitted()
if (!preview && !dry) {
  if (branch !== 'main') stop(`publish only from main (now: ${branch}); use --preview for a preview`)
  if (dirty) stop(`uncommitted changes in the blog or the theme:\n${dirty}`)
  run('git', ['fetch', '--quiet', 'origin', 'main'], { stdio: 'inherit' })
  if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) stop('main is not level with origin/main: git pull first')
}
const sha = git('rev-parse', 'HEAD')
const project = config.cloudflare.project
const dist = join(root, 'dist', 'site')
const wrangler = (a: string[]) => run('pnpm', ['exec', 'wrangler', ...a])
if (promoting) {
  const live = promote({ wrangler, dist, project, sha, label: 'blog' })
  if (!live.ok) stop(live.message)
  console.log(`Live: ${config.domain}`)
  process.exit(0)
}

const build = run(process.execPath, [join(root, 'scripts', 'site.ts'), ...(preview ? ['--drafts'] : [])], { stdio: 'inherit' })
if (build.status !== 0) stop('build failed; nothing was published')
// Gate: no dead link and no overflowing slide goes live (lint/site-check.mjs).
const lint = LINT
if (run('pnpm', ['install', '--frozen-lockfile', '--silent'], { cwd: lint, stdio: 'inherit' }).status !== 0) stop('installing tooling/lint failed')
const check = run(process.execPath, [join(lint, 'site-check.mjs'), join(root, 'dist', 'site'), '--decks', '/slides/'], { stdio: 'inherit' })
if (check.status !== 0) stop('site check failed; nothing was published')
if (dry) process.exit(0)

const list = run('pnpm', ['exec', 'wrangler', 'pages', 'project', 'list'])
if (list.status !== 0) stop(`wrangler doesn't work (first: pnpm exec wrangler login):\n${list.stderr}`)
if (!list.stdout.split(/\r?\n/).some((line) => line.split(/[\s│|]+/).includes(project))) {
  console.log(`Pages project ${project} doesn't exist yet; creating it`)
  // --force: newer wrangler versions otherwise offer to make a Workers project instead.
  const make = run('pnpm', ['exec', 'wrangler', 'pages', 'project', 'create', project, '--production-branch', 'main', '--force'], { stdio: 'inherit' })
  if (make.status !== 0) stop('creating the project failed')
}
if (preview) {
  const deploy = run('pnpm', ['exec', 'wrangler', 'pages', 'deploy', dist,
    '--project-name', project, '--branch', 'preview',
    '--commit-hash', sha, '--commit-message', `blog ${sha.slice(0, 7)}`, '--commit-dirty', String(Boolean(dirty))], { stdio: 'inherit' })
  process.exit(deploy.status ?? 1)
}
const staged = stage({ wrangler, dist, project, sha, label: 'blog', skip: '/slides/' })
if (!staged.ok) stop(staged.message)
console.log(`Staged at ${staged.url}. Nothing is live yet: check the pages listed above, then pnpm run deploy -- --promote`)
