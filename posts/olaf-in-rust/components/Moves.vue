<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * The climb on the 12-hour library in four moves, one per step: clips recognised next to the two
 * budgets of the chip (rust/bench/embedded in olaf-rs at c581710, every move run again on
 * 23 December 2026). Olaf's own settings in indigo from the start, the port in sunflower (the
 * post's one accent). A bar past the dashed line doesn't fit the chip: hatched, its number in red.
 */
const columns = [
  { key: 'recall', name: 'Clips recognised', max: 100, unit: '%', limit: 0, limitName: '' },
  { key: 'storage', name: 'Storage', max: 6, unit: ' MB', limit: 4, limitName: 'chip: 4 MB' },
  { key: 'memory', name: 'Memory', max: 750, unit: ' KiB', limit: 192, limitName: 'chip: 192 KiB' },
] as const
const rows = [
  { move: "Olaf's own settings", recall: 72.5, storage: 2.4, memory: 733, wrong: 0 },
  { move: '1. More evidence', recall: 92.5, storage: 5.9, memory: 366, wrong: 1 },
  { move: '2. Make it fit', recall: 84.7, storage: 3.1, memory: 109, wrong: 0 },
  { move: '3. Lower pitches only', recall: 90.0, storage: 2.9, memory: 140, wrong: 0 },
  { move: '4. Ask more than you store', recall: 92.2, storage: 2.9, memory: 152, wrong: 0 },
]
type Row = typeof rows[number]
type Column = typeof columns[number]
const over = (r: Row, c: Column) => c.limit > 0 && r[c.key] > c.limit
const shown = (r: Row, c: Column) => `${c.key === 'memory' ? r[c.key] : r[c.key].toFixed(1)}${c.unit}`
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  for (let s = 1; s <= 4; s++) {
    step(t => {
      enter(tl, q(`.m${s} .move`), t, { y: 0, x: -8, duration: 0.25 })
      tl.fromTo(q(`.m${s} .bar`), { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'power2.out', stagger: 0.15 }, t + 0.15)
      enter(tl, q(`.m${s} .val`), t + 0.45, { y: 0, stagger: 0.15 })
    })
  }
})
</script>

<template>
  <div ref="root" class="moves">
    <div class="row head"><span /><span v-for="c in columns" :key="c.key">{{ c.name }}<small v-if="c.limit"> {{ c.limitName }}</small></span><span>False positives</span></div>
    <div v-for="(r, i) in rows" :key="r.move" class="row" :class="`m${i}`">
      <span class="move">{{ r.move }}</span>
      <div v-for="c in columns" :key="c.key" class="cell">
        <span class="name">{{ c.name }}</span>
        <div class="track">
          <div class="bar" :class="[i ? 'rust' : 'orig', { over: over(r, c) }]" :style="{ width: `${(r[c.key] / c.max) * 100}%` }" />
          <div v-if="c.limit" class="limit" :style="{ left: `${(c.limit / c.max) * 100}%` }" />
        </div>
        <span class="val" :class="{ over: over(r, c) }">{{ shown(r, c) }}</span>
      </div>
      <div class="cell count"><span class="name">False positives</span><span class="val">{{ r.wrong }}</span></div>
    </div>
  </div>
</template>

<style scoped>
.moves { display: flex; flex-direction: column; gap: 18px; padding-bottom: 8px; }
.row { display: grid; grid-template-columns: 230px 1fr 1fr 1fr 82px; align-items: center; gap: 18px; }
.head { font-size: 17px; color: var(--c-indigo); font-weight: 600; align-items: end; }
.head small { display: block; font-size: 16px; font-weight: 400; color: var(--c-slate); }
.move { font-size: 19px; font-weight: 600; color: var(--c-indigo); }
.cell { display: grid; grid-template-columns: 1fr 80px; align-items: center; gap: 10px; }
.cell.count { grid-template-columns: 1fr; }
.name { display: none; font-size: 16px; color: var(--c-slate); }
.track { position: relative; height: 26px; background: var(--c-track); border-radius: 4px; }
.bar { height: 26px; border-radius: 4px; transform-origin: left center; }
.bar.orig { background: var(--c-indigo); }
.bar.rust { background: var(--c-sunflower); }
.bar.over { mask-image: repeating-linear-gradient(135deg, #000 0 6px, transparent 6px 10px); }
.limit { position: absolute; top: -6px; bottom: -6px; border-left: 2px dashed var(--c-slate); }
.val { font-size: 18px; font-weight: 600; color: var(--c-indigo); white-space: nowrap; }
.val.over { color: #b3261e; }
</style>

<style>
.vis-stage.vis-narrow .moves .head { display: none; }
.vis-stage.vis-narrow .moves .row { grid-template-columns: 1fr; gap: 6px; }
.vis-stage.vis-narrow .moves .cell { grid-template-columns: 128px 1fr 76px; }
.vis-stage.vis-narrow .moves .cell.count { grid-template-columns: 128px 1fr; }
.vis-stage.vis-narrow .moves .name { display: block; }
.vis-stage.vis-narrow .moves .track, .vis-stage.vis-narrow .moves .bar { height: 18px; }
</style>
