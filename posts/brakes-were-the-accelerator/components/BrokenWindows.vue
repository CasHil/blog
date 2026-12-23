<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Broken windows (Hunt and Thomas, The Pragmatic Programmer). Click 1: one window breaks
 * and stays broken. Click 2: the rest follow, because an agent copies what it sees.
 */
const cols = 4, rows = 2, W = 64, H = 78, GX = 34, GY = 34, X0 = 101, Y0 = 160
const windows = Array.from({ length: cols * rows }, (_, i) => ({
  x: X0 + (i % cols) * (W + GX), y: Y0 + Math.floor(i / cols) * (H + GY),
}))
const first = 2
const order = [first, ...windows.keys()].filter((v, i, a) => a.indexOf(v) === i)
// The jagged hole in the middle of the pane, so the cracks read as shattered glass.
const hole = (cx: number, cy: number) =>
  [19, 9, 17, 8, 20, 10, 16, 8, 18, 9].map((rr, k) => {
    const a = k * Math.PI / 5 - 1.2
    return `${k ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`
  }).join(' ') + ' Z'
const crack = (x: number, y: number) =>
  `M${x + W * 0.55} ${y + H * 0.42} L${x + 8} ${y + 10} M${x + W * 0.55} ${y + H * 0.42} L${x + W - 6} ${y + 18}`
  + ` M${x + W * 0.55} ${y + H * 0.42} L${x + W * 0.3} ${y + H - 6} M${x + W * 0.55} ${y + H * 0.42} L${x + W - 10} ${y + H - 14}`
  + ' ' + hole(x + W * 0.55, y + H * 0.42)
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  const panes = q('.win')
  const rest = order.slice(1).map(i => panes[i])
  const breakIt = (els: HTMLElement[], t: number, stagger = 0) => {
    const cracks = els.flatMap(e => [...e.querySelectorAll('.crack')])
    const glass = els.flatMap(e => [...e.querySelectorAll('.glass')])
    tl.fromTo(cracks, { autoAlpha: 0, scale: 0.4, transformOrigin: '55% 42%' }, { autoAlpha: 1, scale: 1, duration: 0.25, stagger, ease: 'back.out(2)' }, t)
    tl.fromTo(glass, { fill: '#F7D77A' }, { fill: '#F3EDDD', duration: 0.25, stagger }, t)
  }
  step(t => { breakIt([panes[first]], t); enter(tl, q('.l1'), t + 0.2, { y: 0, x: -10 }) })
  step(t => { breakIt(rest, t, 0.06); enter(tl, q('.l2'), t + 0.5, { y: 0, x: -10 }) })
})
</script>

<template>
  <div ref="root" class="house">
    <svg viewBox="20 10 520 480" width="520" height="480" aria-hidden="true">
      <path class="roof" d="M30 130 L280 20 L530 130 Z" />
      <rect class="wall" x="40" y="128" width="480" height="360" rx="6" />
      <g v-for="(w, i) in windows" :key="i" class="win">
        <rect class="glass" :x="w.x" :y="w.y" :width="W" :height="H" rx="6" />
        <path class="crack" :d="crack(w.x, w.y)" />
      </g>
      <rect class="door" x="250" y="410" width="60" height="78" rx="6" />
    </svg>
    <div class="labels">
      <p class="l1">One useless comment nobody deletes</p>
      <p class="l2">Agents copy it into the next file</p>
    </div>
  </div>
</template>

<style scoped>
.house { display: flex; align-items: center; gap: 40px; margin-top: -6px; }
svg { height: 290px; width: auto; }
.roof { fill: var(--c-indigo); }
.wall { fill: var(--c-canvas); stroke: var(--c-indigo); stroke-width: 6; }
.glass { fill: #F7D77A; stroke: var(--c-indigo); stroke-width: 4; }
.crack { fill: var(--c-indigo); stroke: var(--c-indigo); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.door { fill: var(--c-slate); }
.labels p { font-family: var(--f-display); font-weight: 700; font-size: 26px; margin: 0 0 28px; }
.l2 { color: var(--c-slate); }
</style>
