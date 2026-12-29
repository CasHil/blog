import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { madeWith } from '../posts/doubletake/proof/made-with.ts'

const RESULTS = new URL('../posts/doubletake/proof/results.json', import.meta.url)
const DEPLOY = 'https://raw.githubusercontent.com/CasHil/cashil.dev/main/.github/workflows/doubletake.yml'
const PIN = /repository: CasHil\/doubletake\n\s+ref: ([0-9a-f]{40})/

async function versionOnline(): Promise<string> {
  const [, commit] = PIN.exec(await (await fetch(DEPLOY)).text()) ?? []
  assert.ok(commit, `${DEPLOY} names no commit of Doubletake`)
  return commit
}

test('the clips in the Doubletake post are filmed as the Doubletake that is online films them', async (t) => {
  const doubletake = mkdtempSync(join(tmpdir(), 'doubletake-'))
  t.after(() => rmSync(doubletake, { recursive: true, force: true }))
  const git = (...args: string[]) => execFileSync('git', args, { cwd: doubletake })
  const commit = await versionOnline()
  git('init', '--quiet')
  git('fetch', '--quiet', '--depth', '1', 'https://github.com/CasHil/doubletake.git', commit)
  git('checkout', '--quiet', 'FETCH_HEAD')
  const filmed = JSON.parse(readFileSync(RESULTS, 'utf8')).madeWith
  assert.equal(filmed, await madeWith(doubletake), `Film the clips again with Doubletake ${commit}: posts/doubletake/proof/README.md says how, and what to look at.`)
})
