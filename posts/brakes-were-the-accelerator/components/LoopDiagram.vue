<script setup lang="ts">
import { ref } from 'vue'
import { enter, pop, stroke, useClickTimeline } from '../visuals'

/**
 * A loop that is safe to leave alone. Click 1: the agent acts and adjusts in a circle.
 * Click 2: a check it can't fake sits in the loop. Click 3: the way out, done or a round limit.
 */
const props = withDefaults(defineProps<{ check?: string }>(), { check: 'Check runs' })
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => {
    stroke(tl, q('.ring')[0] as unknown as SVGPathElement, t, 0.9)
    enter(tl, q('.n-act, .n-adjust'), t + 0.2, { y: 0, scale: 0.8, stagger: 0.2 })
  })
  step(t => pop(tl, q('.n-check'), t))
  step(t => {
    stroke(tl, q('.exit')[0] as unknown as SVGPathElement, t, 0.5)
    enter(tl, q('.n-done'), t + 0.35, { x: -12, y: 0 })
  })
})
</script>

<template>
  <div ref="root" class="loop">
    <svg viewBox="0 0 820 330" width="820" height="330" aria-hidden="true">
      <defs>
        <marker id="loop-head" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" class="head" />
        </marker>
      </defs>
      <path class="ring" d="M250 40 A 130 130 0 1 1 249.9 40" marker-end="url(#loop-head)" />
      <path class="exit" d="M386 196 L 560 196" marker-end="url(#loop-head)" />
      <g class="n-act"><rect x="170" y="14" width="160" height="52" rx="26" /><text x="250" y="48">Agent tries</text></g>
      <g class="n-adjust"><rect x="40" y="236" width="180" height="52" rx="26" /><text x="130" y="270">Agent fixes it</text></g>
      <g class="n-check"><rect x="286" y="170" width="200" height="52" rx="26" class="sun" /><text x="386" y="204">{{ props.check }}</text></g>
      <g class="n-done">
        <text x="580" y="190" class="big">Done</text>
        <text x="580" y="222" class="small">or after three rounds</text>
        <text x="580" y="248" class="small">a human takes over</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.ring, .exit { fill: none; stroke: var(--c-slate); stroke-width: 4; stroke-linecap: round; }
.head { fill: var(--c-slate); }
rect { fill: var(--c-indigo); }
rect.sun { fill: var(--c-sunflower); }
text { font-family: var(--f-display); font-weight: 700; font-size: 22px; fill: var(--c-canvas); text-anchor: middle; }
.n-check text { fill: var(--c-on-accent); }
.n-done text { text-anchor: start; fill: var(--c-indigo); }
.n-done .big { font-size: 30px; font-weight: 800; }
.n-done .small { font-family: var(--f-sans); font-weight: 400; font-size: 20px; fill: var(--c-slate); }
</style>
