<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Time relative to the original, one bar per build. `kind` is "orig" (indigo), "rust" (sunflower,
 * the one accent: it means the Rust port in every figure of this post) or "was" (a Rust build that
 * was replaced, muted). A row with `at` > 0 grows on that step; the rest are there from the start.
 * The dashed line marks 1×, the original's time. Bars start at zero.
 */
type Row = { label: string; value: number; note?: string; kind: 'orig' | 'rust' | 'was'; at?: number }
const props = withDefaults(defineProps<{ groups: { title?: string; rows: Row[] }[]; max?: number; steps?: number }>(),
  { max: 1.5, steps: 1 })

const pct = (v: number) => `${(v / props.max) * 100}%`
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  for (let s = 1; s <= props.steps; s++) {
    step(t => {
      tl.fromTo(q(`.bar.at${s}`), { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'power2.out', stagger: 0.15 }, t)
      enter(tl, q(`.val.at${s}`), t + 0.3, { y: 0, x: -8, stagger: 0.15 })
    })
  }
})
</script>

<template>
  <div ref="root" class="ratio">
    <div v-for="(g, gi) in groups" :key="gi" class="group">
      <p v-if="g.title" class="gtitle">{{ g.title }}</p>
      <div v-for="(r, ri) in g.rows" :key="ri" class="row">
        <span class="lab" :class="r.kind">{{ r.label }}</span>
        <div class="track">
          <div class="one" :style="{ left: pct(1) }" />
          <div class="bar" :class="[r.kind, `at${r.at ?? 0}`]" :style="{ width: pct(r.value) }" />
          <span class="val" :class="[r.kind, `at${r.at ?? 0}`]" :style="{ left: `calc(${pct(r.value)} + 12px)` }">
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
.lab.rust { color: var(--c-indigo); }
.track { position: relative; height: 34px; margin-right: 190px; }
.one { position: absolute; top: -8px; bottom: -8px; border-left: 2px dashed var(--c-slate); opacity: 0.6; }
.bar { position: absolute; left: 0; top: 0; height: 34px; border-radius: var(--r-pill); transform-origin: left center; }
.bar.orig { background: var(--c-indigo); }
.bar.rust { background: var(--c-sunflower); }
.bar.was { background: color-mix(in srgb, var(--c-sunflower) 35%, var(--c-track)); }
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
