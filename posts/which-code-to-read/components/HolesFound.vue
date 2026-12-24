<script setup lang="ts">
import { computed, ref } from 'vue'
import { useClickTimeline } from '../visuals'
import { HOLES, spreadFinds } from './readers'

const readers = spreadFinds()
const root = ref<HTMLElement | null>(null)
const at = ref(1)
const picked = computed(() => readers[at.value - 1])
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => {
    readers.forEach((_, i) => {
      tl.fromTo(q(`.reader-${i} .find`), { scale: 0 }, { scale: 1, duration: 0.25, ease: 'back.out(2)' }, t + i * 0.04)
    })
  })
}, { maxTravel: 2 })
</script>

<template>
  <div ref="root" class="holes">
    <p class="score" aria-live="polite">Developer {{ at }} found <b :class="{ none: !picked.length }">{{ picked.length || 'none' }}</b> of the 7</p>
    <div class="chart">
      <div class="names"><p v-for="(h, i) in HOLES" :key="h.name" :class="{ on: picked.includes(i) }">{{ h.name }}</p></div>
      <div class="readers" aria-hidden="true">
        <span v-for="(finds, i) in readers" :key="i" class="reader" :class="[`reader-${i}`, { at: at === i + 1 }]" @pointerenter="at = i + 1" @click="at = i + 1"><i v-for="(_, hole) in HOLES" :key="hole"><b v-if="finds.includes(hole)" class="find" /></i></span>
      </div>
      <div class="totals"><p v-for="h in HOLES" :key="h.name">{{ h.found }} of 30</p></div>
    </div>
    <label class="pick"><span>Go through all 30</span><input v-model.number="at" type="range" min="1" max="30" step="1"></label>
  </div>
</template>

<style scoped>
.holes { display: grid; gap: 22px; font-size: 21px; color: var(--c-indigo); }
.score { margin: 0; font: 800 32px/1.25 var(--f-display); }
.score .none { color: #b8322a; }
.chart { display: grid; grid-template-columns: 232px 1fr 88px; gap: 18px; }
.names p, .totals p { height: 46px; margin: 0; line-height: 46px; white-space: nowrap; }
.names p { color: var(--c-slate); }
.names .on { color: var(--c-indigo); font-weight: 700; }
.totals p { text-align: right; font-weight: 700; }
.readers { display: grid; grid-template-columns: repeat(30, 1fr); }
.reader { display: grid; border-radius: 999px; }
.reader.at { background: var(--c-indigo); }
.reader i { display: grid; place-items: center; height: 46px; }
.reader i::before { content: ''; grid-area: 1 / 1; width: 6px; height: 6px; border-radius: 50%; background: #d8cfb8; }
.find { grid-area: 1 / 1; width: 16px; height: 16px; border-radius: 50%; background: var(--c-indigo); }
.at .find { background: var(--c-sunflower); }
.pick { display: grid; grid-template-columns: 232px 1fr 88px; align-items: center; gap: 18px; font-weight: 700; }
.pick input { width: 100%; height: 56px; margin: 0; accent-color: var(--c-sunflower); cursor: pointer; }
</style>

<style>
.vis-stage.vis-narrow .holes .chart { position: relative; display: block; }
.vis-stage.vis-narrow .holes .names p { height: 62px; line-height: 28px; }
.vis-stage.vis-narrow .holes .totals { position: absolute; top: 0; right: 0; }
.vis-stage.vis-narrow .holes .totals p { height: 62px; line-height: 28px; }
.vis-stage.vis-narrow .holes .readers { position: absolute; inset: 26px 0 auto; }
.vis-stage.vis-narrow .holes .reader i { height: 62px; padding-bottom: 28px; box-sizing: border-box; }
.vis-stage.vis-narrow .holes .reader.at { background: none; }
.vis-stage.vis-narrow .holes .reader.at i { background: var(--c-indigo) content-box; border-radius: 0; }
.vis-stage.vis-narrow .holes .find { width: 13px; height: 13px; }
.vis-stage.vis-narrow .holes .pick { grid-template-columns: 1fr; gap: 0; }
.vis-stage.vis-narrow .holes .score { font-size: 29px; }
</style>
