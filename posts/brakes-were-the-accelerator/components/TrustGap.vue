<script setup lang="ts">
import { ref } from 'vue'
import { enter, stroke, useClickTimeline } from '../visuals'

/**
 * Kent Beck's point as a picture: code grows fast, trust grows slowly, the gap between them
 * is what waits for review. An illustration, not data. Three clicks: code, trust, the gap.
 */
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => { stroke(tl, q('.code')[0] as unknown as SVGPathElement, t, 0.8); enter(tl, q('.l-code'), t + 0.5, { y: 0 }) })
  step(t => { stroke(tl, q('.trust')[0] as unknown as SVGPathElement, t, 0.8); enter(tl, q('.l-trust'), t + 0.5, { y: 0 }) })
  step(t => { enter(tl, q('.gap'), t, { y: 0, duration: 0.5 }); enter(tl, q('.l-gap'), t + 0.2, { y: 8 }) })
})
</script>

<template>
  <div ref="root" class="trust-gap">
    <svg viewBox="0 0 760 300" width="760" height="300" aria-hidden="true">
      <path class="gap" d="M40 270 C 260 262, 470 190, 640 40 L 640 214 C 470 236, 260 258, 40 270 Z" />
      <line class="axis" x1="40" y1="270" x2="700" y2="270" />
      <line class="axis" x1="40" y1="270" x2="40" y2="20" />
      <path class="code" d="M40 270 C 260 262, 470 190, 640 40" />
      <path class="trust" d="M40 270 C 260 258, 470 236, 640 214" />
      <text class="l-code" x="652" y="48">written</text>
      <text class="l-trust" x="652" y="222">checked</text>
      <text class="l-gap" x="628" y="200" text-anchor="end">waiting for review</text>
      <text class="axis-label" x="700" y="296" text-anchor="end">time</text>
    </svg>
  </div>
</template>

<style scoped>
.axis { stroke: var(--c-border); stroke-width: 2; }
.axis-label { fill: var(--c-slate); font-size: 18px; }
.code, .trust { fill: none; stroke-width: 7; stroke-linecap: round; }
.code { stroke: var(--c-indigo); }
.trust { stroke: var(--c-slate); }
.gap { fill: var(--c-highlight); opacity: 0.75; }
text { font-family: var(--f-sans); font-size: 22px; fill: var(--c-indigo); }
.l-code, .l-trust { font-family: var(--f-display); font-weight: 700; font-size: 24px; }
.l-trust { fill: var(--c-slate); }
.l-gap { font-weight: 600; }
</style>
