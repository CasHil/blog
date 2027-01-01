<script setup lang="ts">
const C = ['4f', '6c', '61', '66', '3e', '91', 'b2', '07']
const rows = [
  { name: 'C, recorded', kind: 'original', bytes: C, verdict: 'the answer key' },
  { name: 'Rust with a borrowed FFT', kind: 'rejected', bytes: ['4f', '6c', '61', '66', '3e', '92', 'b2', '08'], verdict: '2 bytes differ: rejected' },
  { name: 'Rust with Olaf’s FFT', kind: 'passed', bytes: C, verdict: 'the same: now time it' },
]
</script>

<template>
  <div class="same">
    <div v-for="r in rows" :key="r.name" class="row" :class="r.kind">
      <span class="name">{{ r.name }}</span>
      <span class="bytes"><span v-for="(b, k) in r.bytes" :key="k" class="byte" :class="{ off: b !== C[k] }">{{ b }}</span></span>
      <span class="verdict">{{ r.verdict }}</span>
    </div>
  </div>
</template>

<style scoped>
.same { display: flex; flex-direction: column; gap: 18px; padding: 6px 0 10px; }
.row { display: grid; grid-template-columns: 250px auto 1fr; align-items: center; gap: 20px; font-size: 19px; color: var(--c-indigo); }
.bytes { display: flex; gap: 6px; }
.byte { width: 48px; padding: 8px 0; border-radius: var(--r-sm); background: var(--c-track); text-align: center; font: 600 19px/1.2 var(--f-mono); }
.original .byte { background: var(--c-indigo); color: var(--c-canvas); }
.passed .byte { background: var(--c-sunflower); color: var(--c-on-accent); }
.byte.off { background: #b8322a; color: var(--c-canvas); }
.verdict { font-weight: 700; }
.rejected .verdict { color: #b8322a; }
</style>

<style>
.vis-stage.vis-narrow .same .row { grid-template-columns: 1fr; gap: 6px; font-size: 18px; }
.vis-stage.vis-narrow .same .byte { width: 46px; }
</style>
