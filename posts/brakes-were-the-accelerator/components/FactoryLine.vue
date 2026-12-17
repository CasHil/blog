<script setup lang="ts">
import { ref } from 'vue'
import { swap, useClickTimeline } from '../visuals'

/**
 * Matt Pocock's five steps to merge. Every step starts with a human; each click hands one
 * step to an agent, safest first. Approve and merge stay human here, as in the course.
 */
const steps = [
  { name: 'Explore', flip: 1 },
  { name: 'Approve plan', flip: 0 },
  { name: 'Implement', flip: 2 },
  { name: 'First review', flip: 3 },
  { name: 'Merge', flip: 0 },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  for (const n of [1, 2, 3]) {
    step(t => {
      tl.fromTo(q(`.s-${n} .dot`), { backgroundColor: '#FBF7EC', borderColor: '#1F1D52' }, { backgroundColor: '#F2B705', borderColor: '#F2B705', duration: 0.35 }, t)
      swap(tl, q(`.s-${n} .who-you`), q(`.s-${n} .who-agent`), t)
    })
  }
})
</script>

<template>
  <div ref="root" class="factory">
    <div class="line" />
    <div v-for="s in steps" :key="s.name" class="step" :class="s.flip ? `s-${s.flip}` : 'fixed'">
      <div class="dot" />
      <div class="name">{{ s.name }}</div>
      <div class="who">
        <span class="who-you">you</span>
        <span v-if="s.flip" class="who-agent">agent</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.factory { position: relative; display: grid; grid-template-columns: repeat(5, 1fr); width: 848px; }
.line { position: absolute; top: 21px; left: 10%; right: 10%; height: 4px; border-radius: 2px; background: var(--c-border); }
.step { position: relative; display: flex; flex-direction: column; align-items: center; }
.dot { width: 46px; height: 46px; border-radius: 50%; border: 4px solid var(--c-indigo); background: var(--c-canvas); }
.name { margin-top: 16px; font-family: var(--f-display); font-weight: 800; font-size: 25px; }
.who { position: relative; height: 30px; width: 100%; margin-top: 4px; font-size: 21px; color: var(--c-slate); }
.who span { position: absolute; left: 0; right: 0; text-align: center; }
.who-agent { visibility: hidden; color: var(--c-indigo); font-weight: 700; }
</style>
