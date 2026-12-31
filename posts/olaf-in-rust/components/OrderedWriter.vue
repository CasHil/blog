<script setup lang="ts">
import { ref } from 'vue'
import { useClickTimeline } from '../visuals'

const SECONDS = 2.6
const work = [0.7, 0.3, 1, 0.5]
const written = work.map((_, i) => Math.max(...work.slice(0, i + 1)))
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step((t) => {
    work.forEach((done, i) => {
      tl.fromTo(q(`.core${i} .bar`), { scaleX: 0 }, { scaleX: 1, duration: done * SECONDS, ease: 'none' }, t)
      tl.fromTo(q(`.core${i} .wait`), { scaleX: 0 }, { scaleX: 1, duration: Math.max(0.01, (written[i] - done) * SECONDS), ease: 'none' }, t + done * SECONDS)
      if (written[i] > done) tl.fromTo(q(`.core${i} .why`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 }, t + done * SECONDS)
      tl.fromTo(q(`.slot${i} b`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 }, t + written[i] * SECONDS)
    })
  })
}, { maxTravel: 3 })
</script>

<template>
  <div ref="root" class="writer">
    <div v-for="(done, i) in work" :key="i" class="core" :class="`core${i}`">
      <span class="name">Core {{ i + 1 }}, recording {{ i + 1 }}</span>
      <span class="track">
        <span class="bar" :style="{ width: `${done * 100}%` }" />
        <span class="wait" :style="{ left: `${done * 100}%`, width: `${(written[i] - done) * 100}%` }" />
        <span v-if="written[i] > done" class="why" :style="{ left: `${done * 100}%` }">waits for {{ i }}</span>
      </span>
    </div>
    <div class="core index">
      <span class="name">The index</span>
      <span class="slots"><span v-for="(_, i) in work" :key="i" class="slot" :class="`slot${i}`"><b>{{ i + 1 }}</b></span></span>
    </div>
  </div>
</template>

<style scoped>
.writer { display: flex; flex-direction: column; gap: 14px; padding: 6px 0 10px; font-size: 19px; color: var(--c-indigo); }
.core { display: grid; grid-template-columns: 220px 1fr; align-items: center; gap: 20px; }
.track { position: relative; height: 34px; }
.bar, .wait { position: absolute; left: 0; top: 0; bottom: 0; transform-origin: left center; }
.bar { background: var(--c-indigo); }
.wait { border-bottom: 2px dashed var(--c-slate); bottom: 16px; }
.why { position: absolute; top: 0; padding: 0 10px; margin-left: 12px; background: var(--c-canvas); font-size: 18px; line-height: 34px; color: var(--c-slate); }
.index { margin-top: 10px; }
.index .name { font-weight: 700; }
.slots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.slot { height: 46px; background: var(--c-track); }
.slot b { display: grid; place-items: center; height: 100%; background: var(--c-sunflower); color: var(--c-on-accent); font: 700 22px/1 var(--f-display); }
</style>

<style>
.vis-stage.vis-narrow .writer { font-size: 18px; }
.vis-stage.vis-narrow .writer .core { grid-template-columns: 1fr; gap: 4px; }
</style>
