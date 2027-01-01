<script setup lang="ts">
import { ref } from 'vue'
import { useClickTimeline } from '../visuals'
import { ENDINGS } from './trial'

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  ENDINGS.forEach(({ kind }) => step(t => {
    tl.fromTo(q(`.${kind} .count`), { opacity: 0 }, { opacity: 1, duration: 0.3 }, t)
    tl.fromTo(q(`.${kind} i`), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out', stagger: 0.06 }, t)
  }))
}, { maxTravel: 2 })
</script>

<template>
  <div ref="root" class="trial">
    <div v-for="{ how, count, kind } in ENDINGS" :key="kind" class="ending" :class="kind">
      <b class="count">{{ count }}</b>
      <p>{{ how }}</p>
      <span class="changes" aria-hidden="true"><i v-for="n in count" :key="n" /></span>
    </div>
  </div>
</template>

<style scoped>
.trial { display: grid; gap: 26px; color: var(--c-indigo); font-size: 24px; }
.ending { display: grid; grid-template-columns: 84px 330px 1fr; align-items: center; gap: 20px; }
.ending p { margin: 0; line-height: 1.3; }
.count { font: 800 56px/1 var(--f-display); text-align: right; }
.changes { display: flex; flex-wrap: wrap; gap: 8px; }
.changes i { width: 42px; height: 56px; border-radius: 9px; background: var(--c-indigo); }
.seen i { background: var(--c-sunflower); }
.other i { box-sizing: border-box; border: 3px solid var(--c-haze); background: none; }
.missed i { background: #b8322a; }
.missed .count { color: #b8322a; }
</style>

<style>
.vis-stage.vis-narrow .trial .ending { grid-template-columns: 62px 1fr; gap: 10px 8px; }
.vis-stage.vis-narrow .trial .count { font-size: 46px; text-align: left; }
.vis-stage.vis-narrow .trial .changes { grid-column: 1 / -1; gap: 6px; }
.vis-stage.vis-narrow .trial .changes i { width: 38px; height: 46px; border-radius: 8px; }
</style>
