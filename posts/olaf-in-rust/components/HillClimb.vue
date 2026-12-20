<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * The greedy climb for the ESP32 library settings (rust/bench/embedded in olaf-rs), on the 12-hour
 * index: recall as a bar from zero, false alarms and matcher RAM as text. Upstream's settings in
 * indigo, each Rust step in sunflower (the post's one accent: the Rust port). Step n shows row n.
 */
const rows = [
  { label: "Upstream's ESP32 settings", recall: 72.5, fa: 0, ram: '1.3 MB', kind: 'orig' },
  { label: 'Triplets instead of pairs', recall: 81.4, fa: 0, ram: '211 KiB', kind: 'rust' },
  { label: '+ 60 fingerprints per frame', recall: 92.8, fa: 1.6, ram: '680 KiB', kind: 'rust' },
  { label: '+ at least 5 must match', recall: 91.9, fa: 0, ram: '680 KiB', kind: 'rust' },
  { label: '+ candidates kept 4 s', recall: 89.2, fa: 0, ram: '159 KiB', kind: 'rust' },
  { label: '+ store 20 per frame', recall: 85.3, fa: 0, ram: '109 KiB', kind: 'rust' },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  for (let i = 1; i < rows.length; i++) {
    step(t => {
      tl.fromTo(q(`.r${i} .bar`), { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'power2.out' }, t)
      enter(tl, q(`.r${i} .lab, .r${i} .val, .r${i} .ram`), t + 0.2, { y: 0, x: -8, stagger: 0.08 })
    })
  }
})
</script>

<template>
  <div ref="root" class="climb">
    <div class="head"><span /><span>Recall on noisy clips</span><span class="ram">RAM</span></div>
    <div v-for="(r, i) in rows" :key="i" class="row" :class="[`r${i}`, { bad: r.fa > 0 }]">
      <span class="lab">{{ r.label }}</span>
      <div class="track">
        <div class="bar" :class="r.kind" :style="{ width: `${r.recall}%` }" />
        <span class="val" :style="{ left: `calc(${r.recall}% + 10px)` }"><b>{{ r.recall.toFixed(1) }}%</b><span v-if="r.fa" class="fa"> {{ r.fa }}% false alarms</span></span>
      </div>
      <span class="ram">{{ r.ram }}</span>
    </div>
  </div>
</template>

<style scoped>
.climb { display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; }
.head, .row { display: grid; grid-template-columns: 280px 1fr 110px; align-items: center; gap: 16px; }
.head { font-size: 16px; color: var(--c-slate); }
.lab { font-size: 19px; color: var(--c-indigo); text-align: right; }
.track { position: relative; height: 32px; margin-right: 210px; }
.bar { position: absolute; left: 0; top: 0; height: 32px; border-radius: var(--r-pill); transform-origin: left center; }
.bar.orig { background: var(--c-indigo); }
.bar.rust { background: var(--c-sunflower); }
.val { position: absolute; top: 50%; transform: translateY(-50%); white-space: nowrap; font-size: 18px; color: var(--c-slate); }
.val b { font-family: var(--f-display); font-weight: 700; font-size: 20px; color: var(--c-indigo); }
.fa { margin-left: 6px; color: var(--c-indigo); font-weight: 600; }
.ram { font-size: 18px; color: var(--c-slate); text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
</style>

<style>
.vis-stage.vis-narrow .climb .head { display: none; }
.vis-stage.vis-narrow .climb .row { grid-template-columns: 1fr 90px; gap: 4px 10px; }
.vis-stage.vis-narrow .climb .lab { grid-column: 1 / -1; text-align: left; font-size: 18px; }
.vis-stage.vis-narrow .climb .track { margin-right: 120px; height: 26px; }
.vis-stage.vis-narrow .climb .bar { height: 26px; }
.vis-stage.vis-narrow .climb .fa { display: block; position: absolute; left: 0; top: 24px; font-size: 15px; }
.vis-stage.vis-narrow .climb .head { display: grid; grid-template-columns: 1fr 90px; }
.vis-stage.vis-narrow .climb .head span:first-child { display: none; }
</style>
