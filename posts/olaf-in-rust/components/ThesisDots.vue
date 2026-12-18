<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * My 2021 thesis result: 134 movie clips, one dot each. Default setup: 1 found, 133 missed.
 * Tuned: 5 found, 3 named wrongly, 126 missed. No sunflower here: that colour means the Rust
 * port in this post, and this is the original C Olaf.
 */
const rows = [
  { title: 'Default setup', found: 1, wrong: 0, sum: '1 right (filled) · 133 missed (grey)' },
  { title: 'Tuned', found: 5, wrong: 3, sum: '5 right (filled) · 3 wrong (rings) · 126 missed (grey)' },
]
const kind = (r: typeof rows[number], i: number) => (i <= r.found ? 'found' : i <= r.found + r.wrong ? 'wrong' : 'miss')
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  rows.forEach((_, ri) => step(t => {
    enter(tl, q(`.r${ri} .dot.found, .r${ri} .dot.wrong`), t, { y: 0, scale: 0.2, duration: 0.3, stagger: 0.06 })
    enter(tl, q(`.r${ri} .sum`), t + 0.2, { y: 0, x: -8 })
  }))
})
</script>

<template>
  <div ref="root" class="thesis">
    <div v-for="(r, ri) in rows" :key="ri" class="row" :class="`r${ri}`">
      <p class="title">{{ r.title }} <span class="sum">{{ r.sum }}</span></p>
      <div class="grid">
        <div v-for="i in 134" :key="i" class="cell"><div v-if="kind(r, i) !== 'miss'" class="dot" :class="kind(r, i)" /></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.thesis { display: flex; flex-direction: column; gap: 26px; }
.title { margin: 0 0 10px; font-family: var(--f-display); font-weight: 700; font-size: 22px; color: var(--c-indigo); }
.sum { font-family: inherit; font-weight: 400; font-size: 19px; color: var(--c-slate); margin-left: 10px; }
.grid { display: grid; grid-template-columns: repeat(34, 22px); gap: 6px; }
.cell { position: relative; width: 22px; height: 22px; border-radius: 50%; background: var(--c-track); }
.dot { position: absolute; inset: 0; border-radius: 50%; }
.dot.found { background: var(--c-indigo); }
.dot.wrong { background: var(--c-canvas); border: 3px solid var(--c-slate); }
</style>

<style>
.vis-stage.vis-narrow .thesis .grid { grid-template-columns: repeat(17, 20px); gap: 5px; }
.vis-stage.vis-narrow .thesis .cell { width: 20px; height: 20px; }
.vis-stage.vis-narrow .thesis .sum { display: block; margin: 4px 0 0; }
</style>
