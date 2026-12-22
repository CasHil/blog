<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * The greedy climb for the ESP32 library settings (rust/bench/embedded and rust/EXPERIMENTS.md in
 * olaf-rs), on the 12-hour index: recall as a bar from zero, what a dip bought as a note.
 * Upstream's settings in indigo, each kept Rust step in sunflower (the post's one accent: the Rust
 * port). Row 0 shows from the start, each step adds the rows with that `at`.
 */
const rows = [
  { label: "Upstream's ESP32 settings", recall: 72.5, note: '', kind: 'orig', at: 0 },
  { label: 'Triplets instead of pairs', recall: 81.4, note: '', kind: 'rust', at: 1 },
  { label: '+ 60 fingerprints per frame', recall: 92.8, note: 'false positives', kind: 'bad', at: 1 },
  { label: '+ at least 5 must match', recall: 91.9, note: '', kind: 'rust', at: 1 },
  { label: '+ candidates kept 4 s', recall: 89.2, note: 'for RAM', kind: 'rust', at: 2 },
  { label: '+ store 20 per frame', recall: 85.3, note: 'for flash', kind: 'rust', at: 2 },
  { label: '+ two matching tweaks', recall: 86.7, note: '', kind: 'rust', at: 3 },
  { label: '+ peaks only up to 3.5 kHz', recall: 79.4, note: 'halves the index', kind: 'rust', at: 3 },
  { label: '+ store 40 per frame', recall: 90.0, note: '', kind: 'rust', at: 3 },
  { label: '+ queries keep 90 per frame', recall: 92.2, note: '209 KiB RAM', kind: 'rust', at: 4 },
  { label: '+ leaner candidate table', recall: 92.2, note: '152 KiB RAM', kind: 'rust', at: 4 },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  for (let s = 1; s <= 4; s++) {
    step(t => {
      tl.fromTo(q(`.at${s} .bar`), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power2.out', stagger: 0.12 }, t)
      enter(tl, q(`.at${s} .lab, .at${s} .val`), t + 0.15, { y: 0, x: -8, stagger: 0.06 })
    })
  }
})
</script>

<template>
  <div ref="root" class="climb">
    <p class="head">Recall on noisy clips, 12 hours of music, after each change</p>
    <div v-for="(r, i) in rows" :key="i" class="row" :class="[`r${i}`, `at${r.at}`]">
      <span class="lab">{{ r.label }}</span>
      <div class="track">
        <div class="bar" :class="r.kind" :style="{ width: `${r.recall}%` }" />
        <span class="val" :style="{ left: `calc(${r.recall}% + 10px)` }"><b>{{ r.recall.toFixed(1) }}%</b><span v-if="r.note" class="note"> {{ r.note }}</span></span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.climb { display: flex; flex-direction: column; gap: 9px; padding-bottom: 8px; }
.head { margin: 0 0 4px; font-size: 17px; color: var(--c-slate); }
.row { display: grid; grid-template-columns: 300px 1fr; align-items: center; gap: 16px; }
.lab { font-size: 18px; color: var(--c-indigo); text-align: right; }
.track { position: relative; height: 26px; margin-right: 200px; }
.bar { position: absolute; left: 0; top: 0; height: 26px; border-radius: var(--r-pill); transform-origin: left center; }
.bar.orig { background: var(--c-indigo); }
.bar.rust { background: var(--c-sunflower); }
.bar.bad { background: color-mix(in srgb, var(--c-sunflower) 35%, var(--c-track)); }
.val { position: absolute; top: 50%; transform: translateY(-50%); white-space: nowrap; font-size: 17px; color: var(--c-slate); }
.val b { font-family: var(--f-display); font-weight: 700; font-size: 19px; color: var(--c-indigo); }
.note { margin-left: 6px; }
.r2 .note { color: var(--c-indigo); font-weight: 600; }
</style>

<style>
.vis-stage.vis-narrow .climb .row { grid-template-columns: 1fr; gap: 2px; }
.vis-stage.vis-narrow .climb .lab { text-align: left; font-size: 17px; }
.vis-stage.vis-narrow .climb .track { margin-right: 190px; height: 22px; }
.vis-stage.vis-narrow .climb .bar { height: 22px; }
.vis-stage.vis-narrow .climb .head { font-size: 16px; }
</style>
