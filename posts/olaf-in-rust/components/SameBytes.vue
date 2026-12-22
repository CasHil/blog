<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Record and replay, with made-up bytes: what C printed (step 1), what the first Rust port printed
 * with a borrowed FFT, two bytes off (step 2), and the port with Olaf's own FFT, the same (step 3).
 */
const C = ['4f', '6c', '61', '66', '3e', '91', 'b2', '07']
const rows = [
  { name: 'C, recorded', kind: 'orig', bytes: C, verdict: 'the answer key' },
  { name: 'Rust with a borrowed FFT', kind: 'rust', bytes: ['4f', '6c', '61', '66', '3e', '92', 'b2', '08'], verdict: '2 bytes differ: rejected' },
  { name: "Rust with Olaf's FFT", kind: 'rust', bytes: C, verdict: 'the same: now time it' },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  rows.forEach((_, i) => step((t) => {
    enter(tl, q(`.r${i} .byte`), t, { y: 0, x: -6, duration: 0.2, stagger: 0.06 })
    enter(tl, q(`.r${i} .verdict`), t + 0.6, { y: 0, duration: 0.3 })
  }))
})
</script>

<template>
  <div ref="root" class="same">
    <div v-for="(r, i) in rows" :key="i" class="row" :class="[`r${i}`, r.kind]">
      <span class="name">{{ r.name }}</span>
      <span class="bytes"><span v-for="(b, k) in r.bytes" :key="k" class="byte" :class="{ off: b !== C[k] }">{{ b }}</span></span>
      <span class="verdict" :class="{ bad: i === 1 }">{{ r.verdict }}</span>
    </div>
  </div>
</template>

<style scoped>
.same { display: flex; flex-direction: column; gap: 18px; padding: 6px 0 10px; }
.row { display: grid; grid-template-columns: 250px auto 1fr; align-items: center; gap: 20px; font-size: 19px; color: var(--c-indigo); }
.bytes { display: flex; gap: 6px; }
.byte { width: 48px; padding: 8px 0; border-radius: var(--r-sm); text-align: center; font: 600 19px/1.2 var(--f-mono); }
.orig .byte { background: var(--c-indigo); color: var(--c-canvas); }
.rust .byte { background: var(--c-sunflower); color: var(--c-indigo); }
.rust .byte.off { background: #b8322a; color: var(--c-canvas); }
.verdict { font-weight: 700; }
.verdict.bad { color: #b8322a; }
</style>

<style>
.vis-stage.vis-narrow .same .row { grid-template-columns: 1fr; gap: 6px; font-size: 18px; }
.vis-stage.vis-narrow .same .byte { width: 46px; }
</style>
