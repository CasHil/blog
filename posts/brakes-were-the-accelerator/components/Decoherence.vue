<script setup lang="ts">
import { ref } from 'vue'
import { enter, pop, stroke, swap, useClickTimeline } from '../visuals'

/**
 * Maevyn's decoherence made concrete with a made-up state migration (an old store to a new query
 * cache). Click 1: one model, every screen reads from the old store: you know where
 * an order lives. Click 2: half migrated, the list and the overview read from the query cache, so the same
 * order exists twice and you have to ask which copy is right. Click 3: one change ("mark as shipped")
 * has to be made in both places and translated between them; miss one and the detail screen,
 * still on the old store, shows old data.
 * An illustration of the idea, not measured.
 */
const screens = [
  { x: 40, label: 'Order detail' },
  { x: 300, label: 'Order list' },
  { x: 560, label: 'Overview' },
]
const W = 200
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  const lines = (sel: string) => q(sel) as unknown as SVGGeometryElement[]
  step(t => {
    enter(tl, q('.screen'), t, { y: -10, stagger: 0.1 })
    enter(tl, q('.store'), t + 0.2, { y: 10 })
    lines('.to-store').forEach((l, i) => stroke(tl, l, t + 0.4 + i * 0.1, 0.35))
    enter(tl, q('.s1'), t + 0.7, { y: 0 })
  })
  step(t => {
    tl.to(q('.to-store.moves'), { autoAlpha: 0, duration: 0.3 }, t)
    enter(tl, q('.query'), t + 0.1, { y: 10 })
    lines('.to-query').forEach((l, i) => stroke(tl, l, t + 0.35 + i * 0.1, 0.35))
    pop(tl, q('.twice'), t + 0.8)
    swap(tl, q('.s1'), q('.s2'), t + 0.8)
  })
  step(t => {
    enter(tl, q('.change'), t, { y: 12 })
    lines('.edit').forEach((l, i) => stroke(tl, l, t + 0.3 + i * 0.15, 0.35))
    pop(tl, q('.translate'), t + 0.75)
    pop(tl, q('.stale'), t + 1.1)
    swap(tl, q('.s2'), q('.s3'), t + 0.9)
  })
})
</script>

<template>
  <div ref="root" class="deco">
    <svg viewBox="0 0 800 330" width="800" height="330" aria-hidden="true">
      <defs>
        <marker id="deco-head" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0 L10 5 L0 10 z" class="head" />
        </marker>
      </defs>

      <!-- where each screen gets an order from -->
      <!-- the screens that move to the cache sit on its side, so no two lines ever cross -->
      <line class="to-store" x1="140" y1="62" x2="170" y2="150" />
      <line class="to-store moves" x1="400" y1="62" x2="230" y2="150" />
      <line class="to-store moves" x1="660" y1="62" x2="290" y2="150" />
      <line class="to-query" x1="400" y1="62" x2="540" y2="150" />
      <line class="to-query" x1="660" y1="62" x2="660" y2="150" />

      <g v-for="s in screens" :key="s.label" class="screen">
        <rect :x="s.x" y="14" :width="W" height="48" rx="24" />
        <text :x="s.x + W / 2" y="45">{{ s.label }}</text>
      </g>
      <g class="stale">
        <circle cx="232" cy="20" r="15" />
        <text x="232" y="27">!</text>
      </g>

      <g class="store">
        <rect x="70" y="150" width="300" height="74" rx="16" />
        <text x="220" y="182" class="t">Old store</text>
        <text x="220" y="208" class="s">global state</text>
      </g>
      <g class="query">
        <rect x="450" y="150" width="300" height="74" rx="16" />
        <text x="600" y="182" class="t">Query cache</text>
        <text x="600" y="208" class="s">query library</text>
      </g>
      <g class="twice">
        <rect x="372" y="164" width="76" height="46" rx="23" />
        <text x="410" y="195">≠ ?</text>
      </g>

      <!-- one change, made twice -->
      <line class="edit" x1="330" y1="282" x2="230" y2="232" marker-end="url(#deco-head)" />
      <line class="edit" x1="490" y1="282" x2="600" y2="232" marker-end="url(#deco-head)" />
      <g class="change">
        <rect x="280" y="276" width="260" height="48" rx="24" />
        <text x="410" y="307">Change: mark as shipped</text>
      </g>
      <g class="translate">
        <rect x="40" y="262" width="220" height="40" rx="20" />
        <text x="150" y="288">translate to old shape</text>
      </g>
    </svg>
    <div class="say">
      <p class="s1">One way: you know where an order lives</p>
      <p class="s2">Half migrated: two copies. Which one is right?</p>
      <p class="s3">Every change twice, translated. Miss one: a screen shows old data</p>
    </div>
  </div>
</template>

<style scoped>
.deco { display: flex; flex-direction: column; gap: 6px; }
svg { overflow: visible; }
line { stroke-width: 4; stroke-linecap: round; }
.to-store { stroke: var(--c-indigo); }
.to-query { stroke: var(--c-sunflower); }
.edit { stroke: var(--c-slate); stroke-dasharray: none; }
.head { fill: var(--c-slate); }
text { font-family: var(--f-display); font-weight: 700; font-size: 21px; text-anchor: middle; }
.screen rect { fill: #fff; stroke: var(--c-border); stroke-width: 2; }
.screen text { fill: var(--c-indigo); }
.store rect { fill: var(--c-indigo); }
.store text, .query .t { fill: var(--c-canvas); }
.query rect { fill: var(--c-indigo); stroke: var(--c-sunflower); stroke-width: 4; }
.query .t { fill: var(--c-canvas); }
.t { font-size: 24px; font-weight: 800; }
.s { font-family: var(--f-sans); font-weight: 400; font-size: 18px; fill: var(--c-haze); }
.twice rect { fill: var(--c-sunflower); }
.twice text { fill: var(--c-on-accent); font-weight: 800; font-size: 22px; }
.change rect { fill: var(--c-track); stroke: var(--c-slate); stroke-width: 2; }
.change text { fill: var(--c-indigo); font-size: 18px; }
.translate rect { fill: var(--c-sunflower); }
.translate text { fill: var(--c-on-accent); font-size: 16px; font-weight: 800; }
.stale circle { fill: #C2410C; }
.stale text { fill: #fff; font-size: 20px; font-weight: 800; }
.say { position: relative; height: 32px; font-size: 23px; }
.say p { position: absolute; margin: 0; white-space: nowrap; }
</style>
