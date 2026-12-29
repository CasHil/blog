import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const OWN_FILES = ['film.ts', 'dark-letters.patch']

export async function madeWith(doubletake: string): Promise<string> {
  const { stampOf } = await import(pathToFileURL(join(doubletake, 'demo/film/stamps.ts')).href)
  const hash = createHash('sha256').update(stampOf({ script: 'action/record.ts', shows: ['action/publish/comment.ts', 'demo/app', 'demo/changes'], makes: [] }))
  for (const file of OWN_FILES) hash.update(readFileSync(join(import.meta.dirname, file)))
  return hash.digest('hex').slice(0, 16)
}
