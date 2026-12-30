<script setup lang="ts">
const STORAGE = 4, MEMORY = 192, LOW = 70, HIGH = 95
const rows = [
  { change: 'Olaf’s own settings', recall: 72.5, storage: 2.4, memory: 733 },
  { change: 'More fingerprints', recall: 92.5, storage: 5.9, memory: 366 },
  { change: 'Make it fit', recall: 84.7, storage: 3.1, memory: 109 },
  { change: 'Two small changes', recall: 86.7, storage: 3.1, memory: 131 },
  { change: 'Drop the high pitches', recall: 79.4, storage: 1.5, memory: 97, note: 'worse, but half the size' },
  { change: 'Fill the space with low ones', recall: 90.0, storage: 2.9, memory: 140 },
  { change: 'More from the clip', recall: 92.2, storage: 2.9, memory: 152, last: true },
]
type Row = typeof rows[number]
const at = (r: Row) => (r.recall - LOW) / (HIGH - LOW) * 100
const next = (i: number) => rows[i + 1]?.recall ?? 0
const onLeft = (i: number) => next(i) > rows[i].recall && (rows[i - 1]?.recall ?? 100) > rows[i].recall
const fits = (r: Row) => r.storage <= STORAGE && r.memory <= MEMORY
</script>

<template>
  <div class="climb">
    <div class="row head"><span class="change" /><span class="share">Clips recognised</span><span>Storage</span><span>Memory</span></div>
    <div v-for="(r, i) in rows" :key="r.change" class="row" :class="{ last: r.last, over: !fits(r) }">
      <span class="change">{{ r.change }}<small v-if="r.note">{{ r.note }}</small></span>
      <span class="track">
        <svg v-if="i < rows.length - 1" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line :x1="at(r)" y1="0" :x2="at(rows[i + 1])" y2="100" /></svg>
        <i :style="{ left: `${at(r)}%` }" />
        <b :class="{ left: onLeft(i) }" :style="{ left: `${at(r)}%` }">{{ r.recall.toFixed(1) }}%</b>
      </span>
      <span class="pct">{{ r.recall.toFixed(1) }}%<small v-if="r.note">{{ r.note }}</small></span>
      <span class="cost" :class="{ much: r.storage > STORAGE }">{{ r.storage.toFixed(1) }} MB</span>
      <span class="cost" :class="{ much: r.memory > MEMORY }">{{ r.memory }} KiB</span>
    </div>
    <p class="fit"><i /> fits the chip: 4 MB of storage and 192 KiB of memory <span><i class="hollow" /> doesn’t fit</span></p>
  </div>
</template>

<style scoped>
.climb { --row: 54px; padding-bottom: 8px; font-size: 19px; color: var(--c-indigo); }
.row { display: grid; grid-template-columns: 270px 1fr 90px 100px; align-items: center; gap: 24px; height: var(--row); }
.head { height: 34px; font-size: 17px; color: var(--c-slate); }
.head .share ~ span, .cost { text-align: right; }
.pct { display: none; font: 700 20px var(--f-display); }
.change { font-weight: 600; }
small { display: block; font: 400 17px/1.2 var(--f-sans); color: var(--c-slate); }
.track { position: relative; height: var(--row); margin: 0 76px 0 70px; }
svg { position: absolute; left: 0; top: 50%; width: 100%; height: var(--row); overflow: visible; }
line { stroke: #a9a7c4; stroke-width: 3px; vector-effect: non-scaling-stroke; }
.track i, .fit i { box-sizing: border-box; width: 18px; height: 18px; border: 4px solid var(--c-indigo); border-radius: 50%; background: var(--c-indigo); }
.track i { position: absolute; z-index: 1; top: 50%; margin: -9px 0 0 -9px; }
.over .track i, .fit .hollow { background: var(--c-canvas); }
.last .track i { width: 26px; height: 26px; margin: -13px 0 0 -13px; border-color: var(--c-sunflower); background: var(--c-sunflower); }
.track b { position: absolute; z-index: 1; top: 50%; margin: -14px 0 0 18px; padding: 0 4px; line-height: 28px; background: var(--c-canvas); font-family: var(--f-display); }
.track b.left { margin-left: -18px; transform: translateX(-100%); }
.cost { font-variant-numeric: tabular-nums; }
.much { color: #b3261e; font-weight: 700; }
.fit { margin: 16px 0 0; font-size: 17px; color: var(--c-slate); }
.fit i { display: inline-block; margin-right: 6px; vertical-align: -3px; }
.fit span { margin-left: 20px; white-space: nowrap; }
</style>

<style>
.vis-stage.vis-narrow .climb { --row: 64px; font-size: 18px; }
.vis-stage.vis-narrow .climb .row { grid-template-columns: 170px 1fr; grid-template-rows: 26px 26px; gap: 0 14px; align-content: center; }
.vis-stage.vis-narrow .climb .head { height: 34px; grid-template-rows: 1fr; }
.vis-stage.vis-narrow .climb .head .share { grid-column: 2; }
.vis-stage.vis-narrow .climb .share ~ span, .vis-stage.vis-narrow .climb .cost, .vis-stage.vis-narrow .climb .change small { display: none; }
.vis-stage.vis-narrow .climb .change { grid-column: 2; }
.vis-stage.vis-narrow .climb .head .change { grid-column: 1; }
.vis-stage.vis-narrow .climb .track { grid-column: 1; grid-row: 1 / -1; margin: 0 14px; }
.vis-stage.vis-narrow .climb .track b { display: none; }
.vis-stage.vis-narrow .climb .pct { display: block; }
.vis-stage.vis-narrow .climb .pct small { display: inline; margin-left: 10px; }
.vis-stage.vis-narrow .climb .fit span { display: block; margin: 6px 0 0; }
</style>
