<script setup lang="ts">
import { ref } from 'vue'
import { enter, stroke, useClickTimeline } from '../visuals'

/**
 * Matt Pocock's ratchet: a lint rule blocks new violations, and a daily job removes one old one
 * per PR. Click 1: the staircase down. Click 2: the line that never goes up. An illustration.
 */
const steps = 9
const W = 600, H = 220, x0 = 40, y0 = 20
const dx = W / steps, dy = H / steps
let d = `M${x0} ${y0}`
for (let i = 0; i < steps; i++) d += ` H${x0 + (i + 1) * dx} V${y0 + (i + 1) * dy}`
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => { stroke(tl, q('.stairs')[0] as unknown as SVGPathElement, t, 1.1); enter(tl, q('.l-day'), t + 0.8, { y: 0 }) })
  step(t => { stroke(tl, q('.floor')[0] as unknown as SVGPathElement, t, 0.5); enter(tl, q('.l-new'), t + 0.3, { y: 0 }) })
})
</script>

<template>
  <div ref="root" class="ratchet">
    <svg :viewBox="`0 -40 ${W + 260} ${H + 110}`" :width="W + 260" :height="H + 110" aria-hidden="true">
      <line class="axis" :x1="x0" :y1="y0 + H + 10" :x2="x0 + W + 10" :y2="y0 + H + 10" />
      <text class="axis-label" :x="x0 + W + 10" :y="y0 + H + 40" text-anchor="end">days</text>
      <text class="axis-label" :x="x0 + 12" :y="y0 + H - 14">useless comments left in the code</text>
      <path class="stairs" :d="d" />
      <path class="floor" :d="`M${x0} ${y0 - 14} H${x0 + W}`" />
      <text class="l-day" :x="x0 + W + 18" :y="y0 + H + 6">one fewer a day</text>
      <text class="l-new" :x="x0 + W + 18" :y="y0 - 7">new ones: blocked</text>
    </svg>
  </div>
</template>

<style scoped>
.axis { stroke: var(--c-border); stroke-width: 2; }
.axis-label { font-family: var(--f-sans); font-size: 18px; fill: var(--c-slate); }
.stairs { fill: none; stroke: var(--c-indigo); stroke-width: 6; stroke-linejoin: round; stroke-linecap: round; }
.floor { fill: none; stroke: var(--c-sunflower); stroke-width: 6; stroke-linecap: round; stroke-dasharray: 2 12; }
text { font-family: var(--f-display); font-weight: 700; font-size: 22px; fill: var(--c-indigo); }
</style>
