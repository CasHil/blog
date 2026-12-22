<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Parallel indexing, an illustration: four cores each fingerprint a recording and finish in any
 * order (step 1), then one writer adds them to the index in the original order (step 2).
 */
const cores = [
  { time: 0.8, place: 'done 3rd' },
  { time: 0.35, place: 'done 1st' },
  { time: 1, place: 'done 4th' },
  { time: 0.55, place: 'done 2nd' },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step((t) => cores.forEach((c, i) => {
    tl.fromTo(q(`.c${i} .bar`), { scaleX: 0 }, { scaleX: 1, duration: c.time, ease: 'none' }, t)
    enter(tl, q(`.c${i} .place`), t + c.time, { y: 0, x: -6, duration: 0.15 })
  }))
  step((t) => enter(tl, q('.slot b'), t, { y: -14, duration: 0.25, stagger: 0.25 }))
})
</script>

<template>
  <div ref="root" class="ow">
    <div v-for="(c, i) in cores" :key="i" class="core" :class="`c${i}`">
      <span class="name">Core {{ i + 1 }}: recording {{ i + 1 }}</span>
      <span class="track"><span class="bar" :style="{ width: `${c.time * 100}%` }" /></span>
      <span class="place">{{ c.place }}</span>
    </div>
    <div class="writer">
      <span class="name">One writer, one index</span>
      <span class="slots"><span v-for="n in 4" :key="n" class="slot"><b>{{ n }}</b></span></span>
    </div>
  </div>
</template>

<style scoped>
.ow { display: flex; flex-direction: column; gap: 14px; padding: 6px 0 10px; font-size: 19px; color: var(--c-indigo); }
.core { display: grid; grid-template-columns: 250px 1fr 110px; align-items: center; gap: 20px; }
.track { height: 26px; border-radius: var(--r-pill); background: var(--c-track); }
.bar { display: block; height: 100%; border-radius: var(--r-pill); background: var(--c-sunflower); transform-origin: left center; }
.place { color: var(--c-slate); }
.writer { display: grid; grid-template-columns: 250px 1fr; align-items: center; gap: 20px; margin-top: 10px; padding-top: 22px; border-top: 1px solid var(--c-border); }
.writer .name { font-weight: 700; }
.slots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.slot { height: 46px; border-radius: var(--r-sm); background: var(--c-track); overflow: hidden; }
.slot b { display: grid; place-items: center; height: 100%; background: var(--c-sunflower); font: 700 22px/1 var(--f-display); }
</style>

<style>
.vis-stage.vis-narrow .ow { font-size: 18px; }
.vis-stage.vis-narrow .ow .core { grid-template-columns: 1fr 90px; gap: 4px 12px; }
.vis-stage.vis-narrow .ow .name { grid-column: 1 / -1; }
.vis-stage.vis-narrow .ow .writer { grid-template-columns: 1fr; gap: 8px; }
</style>
