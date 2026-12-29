import { execFile, execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { madeWith } from './made-with.ts'

type Step = 'split' | 'tip' | 'dark-letters'
type Clip = { name: string; before: Step[]; after: Step[]; criterion: string; height: number; closeUps?: true }

const SPLIT_STEPS = '   - type "4" into "How many people?"\n   - click "Split the bill"\n   - see "€20 each"'
const CLIPS: Clip[] = [
  { name: 'tip', before: [], after: ['tip'], height: 240, criterion: '1. The bill has a tip of 10%\n   Given /\n   - see "€8"' },
  { name: 'split', before: [], after: ['split'], height: 360, criterion: `1. Everyone sees what to pay\n   Given /\n${SPLIT_STEPS}` },
  { name: 'dark-letters', before: ['split'], after: ['split', 'dark-letters'], height: 360, closeUps: true, criterion: `1. Splitting the bill still works\n   Given / (kept)\n${SPLIT_STEPS}` },
]
const LAYOUTS = [{ name: 'wide', file: '1-side-by-side.webp', width: 1400 }, { name: 'narrow', file: '1-stacked.webp', width: 780 }]
const FIRST_PORT = 4930
const PAGE = 'http://localhost/'

const here = import.meta.dirname
const [checkout] = process.argv.slice(2)
if (!checkout) throw new Error('usage: node posts/doubletake/proof/film.ts <a checkout of CasHil/doubletake, after pnpm install>')
const doubletake = resolve(checkout)
const load = (file: string) => import(pathToFileURL(join(doubletake, file)).href)
const { record } = await load('action/record.ts')
const { commentFor } = await load('action/publish/comment.ts')
const { appFrom } = await load('action/app/start.ts')
const { chromium } = createRequire(join(doubletake, 'package.json'))('playwright')
const work = mkdtempSync(join(tmpdir(), 'bill-'))
const patchOf = (step: Step) => (step === 'dark-letters' ? join(here, 'dark-letters.patch') : join(doubletake, 'demo/changes', step, 'change.patch'))

function appWith(steps: Step[], folder: string, port: number) {
  cpSync(join(doubletake, 'demo/app'), folder, { recursive: true })
  for (const step of steps) execFileSync('git', ['apply', patchOf(step)], { cwd: folder })
  return appFrom({ directory: folder, build: null, start: 'node server.ts', port, ready: { path: '/', loginAllowed: false }, buildTimeout: 60_000, startTimeout: 60_000 })
}

async function framesOf(address: string) {
  const data = await (await fetch(address)).arrayBuffer()
  const decoder = new ImageDecoder({ data, type: 'image/webp' })
  await Promise.all([decoder.tracks.ready, decoder.completed])
  const frames: { picture: string; seconds: number }[] = []
  for (let frameIndex = 0; frameIndex < (decoder.tracks.selectedTrack?.frameCount ?? 0); frameIndex++) {
    const { image } = await decoder.decode({ frameIndex })
    const canvas = Object.assign(document.createElement('canvas'), { width: image.displayWidth, height: image.displayHeight })
    canvas.getContext('2d')?.drawImage(image, 0, 0)
    frames.push({ picture: canvas.toDataURL('image/png').split(',')[1], seconds: (image.duration ?? 0) / 1e6 })
    image.close()
  }
  return frames
}

const encode = (input: string[], output: string[]) => promisify(execFile)('ffmpeg', ['-y', '-loglevel', 'error', ...input, ...output])

async function saveVideo(clip: string, target: string, width: number) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const page = await browser.newPage()
  await page.route(`${PAGE}**`, (route: { request: () => { url: () => string }; fulfill: (answer: object) => Promise<void> }) => route.fulfill(route.request().url().endsWith('.webp') ? { path: clip } : { body: '', contentType: 'text/html' }))
  await page.goto(PAGE)
  const frames: Awaited<ReturnType<typeof framesOf>> = await page.evaluate(framesOf, `${PAGE}clip.webp`)
  await browser.close()
  const folder = mkdtempSync(join(work, 'frames-'))
  const files = frames.map(({ picture }, i) => {
    const file = join(folder, `${i}.png`)
    writeFileSync(file, Buffer.from(picture, 'base64'))
    return file
  })
  const list = join(folder, 'list.txt')
  const lastFile = `file '${files.at(-1)}'\n`
  writeFileSync(list, files.map((file, i) => `file '${file}'\nduration ${frames[i].seconds}\n`).join('') + lastFile)
  const scale = `scale=${width}:-2:flags=lanczos`
  const slides = ['-f', 'concat', '-safe', '0', '-i', list, '-vf', `${scale},fps=25,format=yuv420p`]
  await Promise.all([
    encode(slides, ['-c:v', 'libx264', '-preset', 'veryslow', '-crf', '24', '-movflags', '+faststart', `${target}.mp4`]),
    encode(slides, ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '34', `${target}.webm`]),
    encode(['-i', files[0]], ['-vf', scale, '-quality', '88', `${target}-start.webp`]),
    encode(['-i', files.at(-1) ?? ''], ['-vf', scale, '-quality', '88', `${target}-end.webp`]),
  ])
}

async function saveCloseUps(name: string, out: string, end: { spots: { before: string; after: string }[] } | null) {
  const [spot] = end?.spots ?? []
  if (!spot) return
  await Promise.all((['before', 'after'] as const).map((side) => encode(['-i', join(out, spot[side])], ['-lossless', '1', join(here, `${name}-close-up-${side}.webp`)])))
}

async function film(clip: Clip, port: number) {
  const folder = join(work, clip.name)
  mkdirSync(folder)
  const out = join(folder, 'out')
  const base = appWith(clip.before, join(folder, 'base'), port)
  const pr = appWith(clip.after, join(folder, 'pr'), port)
  const recorded = await record({ body: `## Criteria\n\n${clip.criterion}`, sha: '3f9c2ab', baseSha: '8d41c07', preview: null, base, pr, setup: null, pages: [], out, desktop: { width: 520, height: clip.height } })
  await Promise.all(LAYOUTS.map(({ name, file, width }) => saveVideo(join(out, file), join(here, `${clip.name}-${name}`), width)))
  const [{ title, steps, options, verdict, reason, before, after, end }] = recorded.criteria
  if (clip.closeUps) await saveCloseUps(clip.name, out, end)
  const headline = /^### (.+)$/m.exec(commentFor(recorded, null))?.[1]
  return [clip.name, { headline, title, steps, kept: options.kept === true, verdict, reason, holdsBefore: before.held, holdsAfter: after.held, lastPictures: end?.look ?? null }]
}

const doubletakeCommit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: doubletake, encoding: 'utf8' }).trim()
const clips = Object.fromEntries(await Promise.all(CLIPS.map((clip, i) => film(clip, FIRST_PORT + i))))
writeFileSync(join(here, 'results.json'), `${JSON.stringify({ doubletakeCommit, madeWith: await madeWith(doubletake), clips }, null, 2)}\n`)
console.log(readFileSync(join(here, 'results.json'), 'utf8'))
