const files = import.meta.glob<string>('../proof/*.{mp4,webm,webp}', { eager: true, query: '?url', import: 'default' })

const LAYOUTS = [
  { layout: 'wide', width: 1400 },
  { layout: 'narrow', width: 780 },
] as const
const HEIGHTS = { tip: { wide: 536, narrow: 1204 }, split: { wide: 696, narrow: 1564 }, 'dark-letters': { wide: 696, narrow: 1564 } }
const SEEN = {
  tip: 'The check “The bill has a tip of 10%” runs on two bills at once. Before the change the total is €80, and the browser finds “€8” in it. After the change there is a line “€8 tip included”, and the browser finds “€8” there. Both end on one green bar.',
  split: 'The browser tries to split the bill on both versions. Before the change there is no field for the number of people, and it ends on a red bar. After the change it types 4, clicks Split the bill, and the page says “€20 each”. It ends on a green bar.',
  'dark-letters': 'The browser splits the bill on both versions. Before the change “€20 each” is white on blue. After the change it is dark blue on blue, hard to read. Both end on one green bar: Splitting the bill still works.',
}

type Box = [left: number, top: number, right: number, bottom: number]
const MARKS: Partial<Record<ClipName, Record<'wide' | 'narrow', Box[]>>> = {
  tip: { wide: [[547, 56, 605, 96], [923, 67, 955, 95]], narrow: [[615, 64, 679, 107], [245, 677, 280, 710]] },
}

export type ClipName = keyof typeof SEEN

const percent = (part: number, whole: number) => `${part / whole * 100}%`
const placed = ([left, top, right, bottom]: Box, width: number, height: number) => ({ left: percent(left, width), top: percent(top, height), width: percent(right - left, width), height: percent(bottom - top, height) })

export const clipsOf = (name: ClipName) => LAYOUTS.map(({ layout, width }) => {
  const file = (end: string) => files[`../proof/${name}-${layout}${end}`]
  const height = HEIGHTS[name][layout]
  const marks = (MARKS[name]?.[layout] ?? []).map((box) => placed(box, width, height))
  return { layout, width, height, marks, alt: SEEN[name], mp4: file('.mp4'), webm: file('.webm'), start: file('-start.webp'), end: file('-end.webp') }
})
