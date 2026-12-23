<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Five real changes from the speed climb (olaf-rs EXPERIMENTS.md and pull request 25), one per
 * step: is the output still the same, how long does it take next to the build before it, and is it
 * kept. 0.79 is 0.54 divided by 0.68. The change that altered the output was never timed.
 */
const rows = [
  { change: 'Skip work nobody needs', same: true, time: '0.79×', kept: true, why: 'kept' },
  { change: 'Multiply and add in one step', same: false, time: 'not timed', kept: false, why: 'dropped' },
  { change: 'Rearrange the code to fit how it runs', same: true, time: '0.98×', kept: false, why: 'dropped: too little' },
  { change: 'Build for newer CPUs only', same: true, time: '0.93×', kept: false, why: 'dropped: fails on older ones' },
  { change: 'Two loops built twice, for old and new', same: true, time: '0.92×', kept: true, why: 'kept' },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  rows.forEach((_, i) => step((t) => {
    enter(tl, q(`.j${i} .change`), t, { y: 0, x: -12, duration: 0.25 })
    enter(tl, q(`.j${i} .same`), t + 0.3, { y: 0, duration: 0.2 })
    enter(tl, q(`.j${i} .time`), t + 0.55, { y: 0, duration: 0.2 })
    enter(tl, q(`.j${i} .why`), t + 0.8, { y: 0, duration: 0.25 })
  }))
})
</script>

<template>
  <div ref="root" class="experiments">
    <div class="row head"><span>One change</span><span>Same bytes?</span><span>Time</span><span>Verdict</span></div>
    <div v-for="(r, i) in rows" :key="i" class="row" :class="`j${i}`">
      <span class="change">{{ r.change }}</span>
      <span class="same" :class="{ bad: !r.same }">{{ r.same ? '✓ same' : '✕ differ' }}</span>
      <span class="time">{{ r.time }}</span>
      <span class="why" :class="{ kept: r.kept }">{{ r.why }}</span>
    </div>
  </div>
</template>

<style scoped>
.experiments { padding: 4px 0 10px; font-size: 19px; color: var(--c-indigo); }
.row { display: grid; grid-template-columns: 1fr 130px 110px 250px; align-items: center; gap: 16px; min-height: 54px; border-bottom: 1px solid var(--c-border); }
.row:last-child { border-bottom: 0; }
.head { min-height: 38px; font-size: 17px; color: var(--c-slate); }
.change { font-weight: 700; }
.same.bad { color: #b8322a; font-weight: 700; }
.time { font-variant-numeric: tabular-nums; }
.why { justify-self: start; color: var(--c-slate); }
.why.kept { padding: 6px 18px; border-radius: var(--r-pill); background: var(--c-sunflower); color: var(--c-indigo); font-weight: 700; }
</style>

<style>
.vis-stage.vis-narrow .experiments .head { display: none; }
.vis-stage.vis-narrow .experiments .row { grid-template-columns: 84px 80px 1fr; gap: 4px 12px; padding: 12px 0; font-size: 17px; }
.vis-stage.vis-narrow .experiments .change { grid-column: 1 / -1; font-size: 18px; }
.vis-stage.vis-narrow .experiments .why { justify-self: end; }
</style>
