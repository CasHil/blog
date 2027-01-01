<script setup lang="ts">
type Row = { label: string; value: number; note?: string; kind: 'original' | 'step' | 'now' }
const props = withDefaults(defineProps<{ groups: { title?: string; rows: Row[] }[]; max?: number }>(),
  { max: 1.1 })

const pct = (v: number) => `${(v / props.max) * 100}%`
</script>

<template>
  <div class="ratio">
    <div v-for="(g, gi) in groups" :key="gi" class="group">
      <p v-if="g.title" class="gtitle">{{ g.title }}</p>
      <div v-for="(r, ri) in g.rows" :key="ri" class="row">
        <span class="lab" :class="r.kind">{{ r.label }}</span>
        <div class="track">
          <div class="one" :style="{ left: pct(1) }" />
          <div class="bar" :class="r.kind" :style="{ width: pct(r.value) }" />
          <span class="val" :class="r.kind" :style="{ left: `calc(${pct(r.value)} + 12px)` }">
            <b>{{ r.value.toFixed(2) }}×</b><span v-if="r.note" class="note"> {{ r.note }}</span>
          </span>
        </div>
      </div>
    </div>
    <p class="axis">Time relative to the original (dashed line, 1×). Shorter is faster.</p>
  </div>
</template>

<style scoped>
.ratio { display: flex; flex-direction: column; gap: 26px; padding: 4px 0 10px; }
.group { display: flex; flex-direction: column; gap: 12px; }
.gtitle { margin: 0; font-family: var(--f-display); font-weight: 700; font-size: 22px; color: var(--c-indigo); }
.row { display: grid; grid-template-columns: 300px 1fr; align-items: center; gap: 16px; }
.lab { font-size: 19px; color: var(--c-slate); text-align: right; }
.lab.now { color: var(--c-indigo); font-weight: 700; }
.track { position: relative; height: 34px; margin-right: 190px; }
.one { position: absolute; top: -8px; bottom: -8px; border-left: 2px dashed var(--c-slate); opacity: 0.6; }
.bar { position: absolute; left: 0; top: 0; height: 34px; }
.bar.original { background: var(--c-indigo); }
.bar.now { background: var(--c-sunflower); }
.bar.step { background: #5a9aa2; }
.val { position: absolute; top: 50%; transform: translateY(-50%); white-space: nowrap; font-size: 19px; color: var(--c-slate); background: var(--c-canvas); padding: 0 6px; }
.note { margin-left: 6px; }
.val b { font-family: var(--f-display); font-weight: 700; color: var(--c-indigo); font-size: 21px; }
.axis { margin: 0; font-size: 17px; color: var(--c-slate); }
</style>

<style>
.vis-stage.vis-narrow .ratio .row { grid-template-columns: 1fr; gap: 4px; }
.vis-stage.vis-narrow .ratio .lab { text-align: left; font-size: 18px; }
.vis-stage.vis-narrow .ratio .track { margin-right: 150px; height: 28px; }
.vis-stage.vis-narrow .ratio .bar { height: 28px; }
.vis-stage.vis-narrow .ratio .note { display: none; }
</style>
