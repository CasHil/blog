<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Recall on noisy 10-second clips as the ESP32 index grows (rust/bench/embedded in olaf-rs):
 * upstream's pair settings in indigo (step 1), the Rust port's library settings in sunflower,
 * the post's one accent (step 2). Bars from zero, values and matcher RAM on the bars.
 */
const rows = [
  { size: '10 min', pairs: 91.7, pram: '134 KiB', lib: 92.2, lram: '59 KiB' },
  { size: '1 hour', pairs: 90.6, pram: '365 KiB', lib: 92.2, lram: '65 KiB' },
  { size: '4 hours', pairs: 83.3, pram: '452 KiB', lib: 92.2, lram: '87 KiB' },
  { size: '12 hours', pairs: 72.5, pram: '733 KiB', lib: 92.2, lram: '152 KiB' },
  { size: '24 hours', pairs: 57.5, pram: '881 KiB', lib: 90.0, lram: '237 KiB' },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  for (const k of ['pairs', 'lib']) {
    step(t => {
      tl.fromTo(q(`.bar.${k}`), { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'power2.out', stagger: 0.08 }, t)
      enter(tl, q(`.val.${k}`), t + 0.3, { y: 0, x: -8, stagger: 0.08 })
    })
  }
})
</script>

<template>
  <div ref="root" class="pvl">
    <p class="key"><span class="k"><span class="sw pairs" />Upstream's settings: pairs</span><span class="k"><span class="sw lib" />Rust port's library settings: triplets</span></p>
    <div v-for="(r, i) in rows" :key="i" class="row">
      <span class="size">{{ r.size }}</span>
      <div class="tracks">
        <div class="track">
          <div class="bar pairs" :style="{ width: `${r.pairs}%` }" />
          <span class="val pairs"><b>{{ r.pairs.toFixed(1) }}%</b> · {{ r.pram }}</span>
        </div>
        <div class="track">
          <div class="bar lib" :style="{ width: `${r.lib}%` }" />
          <span class="val lib"><b>{{ r.lib.toFixed(1) }}%</b> · {{ r.lram }}</span>
        </div>
      </div>
    </div>
    <p class="axis">Library size, then recall on noisy clips · memory the matcher needs</p>
  </div>
</template>

<style scoped>
.pvl { display: flex; flex-direction: column; gap: 16px; padding-bottom: 6px; }
.key { margin: 0 0 4px; font-size: 18px; color: var(--c-slate); display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.sw { display: inline-block; width: 18px; height: 18px; border-radius: 4px; }
.k { display: inline-flex; align-items: center; gap: 8px; margin-right: 18px; }
.sw.pairs, .bar.pairs { background: var(--c-indigo); }
.sw.lib, .bar.lib { background: var(--c-sunflower); }
.row { display: grid; grid-template-columns: 110px 1fr; align-items: center; gap: 16px; }
.size { font-size: 19px; color: var(--c-indigo); text-align: right; font-weight: 600; }
.tracks { display: flex; flex-direction: column; gap: 5px; margin-right: 200px; }
.track { position: relative; height: 22px; }
.bar { position: absolute; left: 0; top: 0; height: 22px; border-radius: var(--r-pill); transform-origin: left center; }
.val { position: absolute; left: calc(100% + 12px); line-height: 22px; top: 50%; transform: translateY(-50%); white-space: nowrap; font-size: 17px; color: var(--c-slate); }
.val b { font-family: var(--f-display); font-weight: 700; font-size: 18px; color: var(--c-indigo); }
.axis { margin: 0; font-size: 17px; color: var(--c-slate); }
</style>

<style>
.vis-stage.vis-narrow .pvl .row { grid-template-columns: 1fr; gap: 4px; }
.vis-stage.vis-narrow .pvl .size { text-align: left; font-size: 18px; }
.vis-stage.vis-narrow .pvl .tracks { margin-right: 160px; }
.vis-stage.vis-narrow .pvl .key { font-size: 16px; }
</style>
