<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Dex Horthy's dumb zone. Click 1: one long session fills its context past the line.
 * Click 2: three fresh sessions, each handing over a file, all stay clear of it.
 */
const fresh = [
  { from: 'Chat 1: discuss', file: 'plan we review', fill: 0.42 },
  { from: 'Chat 2: split', file: 'tickets', fill: 0.3 },
  { from: 'Chat 3: build', file: 'PR', fill: 0.48 },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => {
    tl.fromTo(q('.long .fill'), { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: 'power1.inOut', transformOrigin: 'left center' }, t)
    enter(tl, q('.long .tag'), t + 0.9, { y: 0 })
  })
  step(t => {
    enter(tl, q('.fresh-row'), t, { y: 0, stagger: 0.1, duration: 0.35 })
    tl.fromTo(q('.fresh-row .fill'), { scaleX: 0 }, { scaleX: 1, duration: 0.35, stagger: 0.1, transformOrigin: 'left center' }, t + 0.1)
    enter(tl, q('.fresh-row .file'), t + 0.35, { y: 8, stagger: 0.08, duration: 0.3 })
  })
})
</script>

<template>
  <div ref="root" class="sessions">
    <div class="row long">
      <div class="name">One long chat</div>
      <div class="track"><div class="dumb" /><div class="fill" style="width: 94%" /></div>
      <div class="tag">agent loses track</div>
    </div>
    <div v-for="s in fresh" :key="s.from" class="row fresh-row">
      <div class="name">{{ s.from }}</div>
      <div class="track short"><div class="dumb" /><div class="fill" :style="{ width: `${s.fill * 100}%` }" /></div>
      <div class="file">{{ s.file }}</div>
    </div>
  </div>
</template>

<style scoped>
.sessions { position: relative; width: 848px; padding-top: 10px; }
.fill-label { position: absolute; top: 0; left: 218px; font-size: 18px; color: var(--c-slate); }
.zone-label { position: absolute; top: 0; left: calc(200px + 0.62 * 430px); font-size: 18px; color: var(--c-slate); }
.row { display: grid; grid-template-columns: 200px 430px 1fr; align-items: center; gap: 0 18px; margin-bottom: 18px; }
.row.long { margin-bottom: 34px; }
.name { font-family: var(--f-display); font-weight: 700; font-size: 22px; }
.track { position: relative; height: 34px; border-radius: 10px; background: var(--c-track); overflow: hidden; }
.track.short { height: 26px; }
.dumb { display: none; position: absolute; top: 0; bottom: 0; left: 62%; right: 0;
  background: repeating-linear-gradient(135deg, var(--c-border) 0 6px, transparent 6px 13px); }
.fill { position: absolute; top: 0; bottom: 0; left: 0; border-radius: 10px; background: var(--c-indigo); }
.long .fill { background: var(--c-slate); }
.tag { white-space: nowrap; font-size: 20px; color: var(--c-slate); }
.file { justify-self: start; white-space: nowrap; font-family: var(--f-mono); font-size: 18px; padding: 3px 12px; border-radius: var(--r-pill); background: var(--c-sunflower); color: var(--c-on-accent); }
</style>
