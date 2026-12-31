import { readFileSync, writeFileSync } from 'node:fs'

const [songFile, clipFile, out] = process.argv.slice(2)
if (!out) throw new Error('usage: node match.ts SONG.peaks CLIP.peaks OUT.json')

type Peak = { hop: number, bin: number }
const SECONDS = 256 / 16000, HZ = 16000 / 1024, TOP_HZ = 3500, NEAR = 1, LINKED_HOPS = 30, MIN_BINS = 6, MAX_BINS = 60

const read = (file: string): Peak[] => {
  const bytes = readFileSync(file)
  return Array.from({ length: bytes.length / 4 }, (_, i) => bytes.readUInt32LE(i * 4))
    .map((packed) => ({ hop: packed >>> 9, bin: packed & 511 }))
    .filter(({ bin }) => bin * HZ < TOP_HZ)
}
const song = read(songFile), clip = read(clipFile)

const agreeing = new Map<number, number>()
for (const c of clip) for (const s of song) if (Math.abs(c.bin - s.bin) <= NEAR) agreeing.set(s.hop - c.hop, (agreeing.get(s.hop - c.hop) ?? 0) + 1)
const around = (shift: number) => [-1, 0, 1].reduce((sum, d) => sum + (agreeing.get(shift + d) ?? 0), 0)
const shift = [...agreeing.keys()].reduce((best, s) => (around(s) > around(best) ? s : best))
const twin = (c: Peak) => song.findIndex((s) => Math.abs(s.hop - c.hop - shift) <= NEAR && Math.abs(s.bin - c.bin) <= NEAR)

const matched = clip.map((c, i) => ({ ...c, i, twin: twin(c) })).filter((c) => c.twin >= 0)
const prints: (typeof matched)[] = []
let free = 0
for (const a of matched) {
  if (a.hop < free) continue
  const near = matched.filter((b) => b.hop > a.hop + 3 && b.hop <= a.hop + LINKED_HOPS)
  const far = (p: Peak, q: Peak) => Math.abs(p.bin - q.bin) >= MIN_BINS && Math.abs(p.bin - q.bin) <= MAX_BINS
  const b = near.find((p) => far(p, a)), c = b && near.findLast((p) => p.hop > b.hop + 3 && far(p, b) && far(p, a))
  if (!b || !c) continue
  prints.push([a, b, c])
  free = c.hop + LINKED_HOPS
}
const spot = ({ hop, bin }: Peak) => [Number((hop * SECONDS).toFixed(2)), Math.round(bin * HZ)]
writeFileSync(out, JSON.stringify({
  at: Number((shift * SECONDS).toFixed(1)),
  song: song.map(spot),
  clip: clip.map(spot),
  twins: matched.map((c) => [c.i, c.twin]),
  prints: prints.map((p) => p.map((c) => c.i)),
}) + '\n')
console.log(`clip starts ${(shift * SECONDS).toFixed(2)} s into the song: ${matched.length} of ${clip.length} peaks are there, ${prints.length} fingerprints drawn`)
