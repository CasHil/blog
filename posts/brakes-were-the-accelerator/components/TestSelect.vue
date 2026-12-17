<script setup lang="ts">
import { ref } from 'vue'
import { swap, useClickTimeline } from '../visuals'

/**
 * Test impact analysis. Click 1: a change runs the full suite. Click 2: only the tests that the
 * change can touch, picked from the history of earlier runs. An illustration with 48 tests.
 */
const picked = new Set([3, 4, 12, 20, 21, 29])
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => {
    tl.fromTo(q('.t'), { backgroundColor: '#F3EDDD' }, { backgroundColor: '#1F1D52', duration: 0.2, stagger: { each: 0.012, from: 'start' } }, t)
    swap(tl, q('.cap-0'), q('.cap-1'), t)
  })
  step(t => {
    tl.fromTo(q('.t:not(.pick)'), { backgroundColor: '#1F1D52' }, { backgroundColor: '#F3EDDD', duration: 0.35 }, t)
    tl.fromTo(q('.t.pick'), { backgroundColor: '#1F1D52' }, { backgroundColor: '#F2B705', duration: 0.35 }, t)
    swap(tl, q('.cap-1'), q('.cap-2'), t)
  })
})
</script>

<template>
  <div ref="root" class="select">
    <div class="grid">
      <span v-for="i in 48" :key="i" class="t" :class="{ pick: picked.has(i - 1) }" />
    </div>
    <div class="caps">
      <div class="cap cap-0"><b>48</b> tests in the suite</div>
      <div class="cap cap-1"><b>48</b> run on every push</div>
      <div class="cap cap-2"><b>6</b> run for this change</div>
    </div>
  </div>
</template>

<style scoped>
.select { display: flex; align-items: center; gap: 48px; }
.grid { display: grid; grid-template-columns: repeat(12, 30px); gap: 9px; }
.t { width: 30px; height: 30px; border-radius: 7px; background: var(--c-track); }
.caps { position: relative; width: 300px; height: 90px; }
.cap { position: absolute; inset: 0; font-size: 26px; line-height: 1.2; }
.cap b { display: block; font-family: var(--f-display); font-weight: 800; font-size: 64px; line-height: 1; }
.cap-1, .cap-2 { visibility: hidden; }
</style>
