<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Clips recognised, and the memory it takes, as the library on the chip grows (rust/bench/embedded
 * in olaf-rs). Olaf's own ESP32 settings in indigo on step 1. With `after`, the settings the climb
 * ended on follow in sunflower (the post's one accent: the Rust port) on step 2. Bars from zero.
 */
const props = withDefaults(defineProps<{ after?: boolean }>(), { after: false })
const LIMIT = 192
const rows = [
  { size: '10 minutes', own: [91.7, 134], climbed: [92.2, 59] },
  { size: '1 hour', own: [90.6, 365], climbed: [92.2, 65] },
  { size: '4 hours', own: [83.3, 452], climbed: [92.2, 87] },
  { size: '12 hours', own: [72.5, 733], climbed: [92.2, 152] },
  { size: '24 hours', own: [57.5, 881], climbed: [90.0, 237] },
]
const kinds = props.after ? ['own', 'climbed'] as const : ['own'] as const
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  for (const k of kinds) {
    step(t => {
      tl.fromTo(q(`.bar.${k}`), { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'power2.out', stagger: 0.12 }, t)
      enter(tl, q(`.val.${k}`), t + 0.3, { y: 0, x: -8, stagger: 0.12 })
    })
  }
})
</script>

<template>
  <div ref="root" class="grows">
    <p v-if="after" class="key"><span class="k"><span class="sw own" />Olaf's own settings</span><span class="k"><span class="sw climbed" />The new settings</span></p>
    <div class="row head"><span>Library</span><div class="tracks"><div class="track">Clips recognised<span class="val">Memory</span></div></div></div>
    <div v-for="r in rows" :key="r.size" class="row">
      <span class="size">{{ r.size }}</span>
      <div class="tracks">
        <div v-for="k in kinds" :key="k" class="track">
          <div class="bar" :class="k" :style="{ width: `${r[k][0]}%` }" />
          <span class="val" :class="k"><b>{{ r[k][0].toFixed(1) }}%</b> <span :class="{ over: r[k][1] > LIMIT }">{{ r[k][1] }} KiB</span></span>
        </div>
      </div>
    </div>
    <p class="axis">Bars show the clips recognised, with the memory it takes next to them. <span class="over">Red</span> doesn’t fit in the 192 KiB there is for it.</p>
  </div>
</template>

<style scoped>
.grows { display: flex; flex-direction: column; gap: 14px; padding-bottom: 6px; }
.key { margin: 0 0 4px; font-size: 18px; color: var(--c-slate); display: flex; flex-wrap: wrap; gap: 6px 28px; }
.k { display: inline-flex; align-items: center; gap: 8px; }
.sw { display: inline-block; width: 18px; height: 18px; border-radius: 4px; }
.sw.own, .bar.own { background: var(--c-indigo); }
.sw.climbed, .bar.climbed { background: var(--c-sunflower); }
.row { display: grid; grid-template-columns: 120px 1fr; align-items: center; gap: 16px; }
.head { font-size: 17px; color: var(--c-slate); }
.head .val { padding-left: 69px; font-size: 17px; }
.size { font-size: 19px; color: var(--c-indigo); font-weight: 600; }
.tracks { display: flex; flex-direction: column; gap: 5px; margin-right: 190px; }
.track { position: relative; height: 24px; }
.bar { position: absolute; left: 0; top: 0; height: 24px; border-radius: var(--r-pill); transform-origin: left center; }
.val { position: absolute; left: calc(100% + 12px); line-height: 24px; top: 0; white-space: nowrap; font-size: 18px; color: var(--c-slate); }
.val b { display: inline-block; min-width: 64px; font-family: var(--f-display); font-weight: 700; font-size: 19px; color: var(--c-indigo); }
.over { color: #b3261e; font-weight: 600; }
.axis { margin: 0; font-size: 17px; color: var(--c-slate); }
</style>

<style>
.vis-stage.vis-narrow .grows .row { grid-template-columns: 1fr; gap: 4px; }
.vis-stage.vis-narrow .grows .head { display: none; }
.vis-stage.vis-narrow .grows .tracks { margin-right: 165px; }
</style>
