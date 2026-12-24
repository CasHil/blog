<script setup lang="ts">
import { ref } from 'vue'
import { useClickTimeline } from '../visuals'

const REVIEWERS = 30
const holes = [
  ['Cross-site scripting 1', 22],
  ['Cross-site scripting 2', 11],
  ['SQL injection 1', 11],
  ['Cross-site scripting 3', 9],
  ['Cross-site scripting 4', 6],
  ['SQL injection 2', 6],
  ['Request forgery', 5],
] as const
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => {
    tl.fromTo(q('.found'), { opacity: 0 }, { opacity: 1, duration: 0.2, stagger: 0.02 }, t)
  })
})
</script>

<template>
  <div ref="root" class="holes">
    <div v-for="([name, found], i) in holes" :key="i" class="hole">
      <span class="name">{{ name }}</span>
      <span class="people"><i v-for="n in REVIEWERS" :key="n"><b v-if="n <= found" class="found" /></i></span>
      <span class="count">{{ found }} of {{ REVIEWERS }}</span>
    </div>
  </div>
</template>

<style scoped>
.holes { display: grid; gap: 14px; max-width: 900px; margin: 0 auto; font-size: 22px; color: var(--c-indigo); }
.hole { display: grid; grid-template-columns: 240px 1fr 100px; align-items: center; gap: 18px; }
.people { display: grid; grid-template-columns: repeat(30, 1fr); gap: 4px; }
.people i { aspect-ratio: 1; border-radius: 50%; background: var(--c-border); }
.people b { display: block; width: 100%; height: 100%; border-radius: 50%; background: var(--c-indigo); }
.count { font-weight: 700; text-align: right; white-space: nowrap; }
</style>

<style>
.vis-stage.vis-narrow .hole { grid-template-columns: 1fr auto; gap: 6px 12px; }
.vis-stage.vis-narrow .hole .people { grid-row: 2; grid-column: 1 / -1; gap: 3px; }
</style>
