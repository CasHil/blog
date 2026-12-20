<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Lauren Tan's ladder, strongest layer on top. A correction (the sunflower dot) starts as
 * something a human has to remember and climbs one layer per click.
 */
const props = withDefaults(defineProps<{ label?: string; stuck?: string; stop?: number }>(), { label: 'a review comment', stop: 0 })
const layers = ['Architecture, types: build fails', 'Lint rules and tests: CI refuses it', 'AGENTS.md: notes for the agent', 'A human has to remember it']
const ROW = 66
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  const dot = q('.dot')
  const label = q('.dot-label')
  for (let i = layers.length - 1; i > props.stop; i--) {
    step(t => {
      tl.fromTo(dot, { y: i * ROW }, { y: (i - 1) * ROW, duration: 0.55, ease: 'back.out(1.4)' }, t)
      tl.fromTo(label, { y: i * ROW }, { y: (i - 1) * ROW, duration: 0.55, ease: 'back.out(1.4)' }, t)
      if (i === props.stop + 1) {
        enter(tl, q('.strong'), t + 0.4, { y: 0, x: -10 })
        if (props.stuck) enter(tl, q('.stuck'), t + 0.6, { y: 0, x: -10 })
      }
    })
  }
})
</script>

<template>
  <div ref="root" class="ladder">
    <div class="axis"><span>stronger</span><span>weaker</span></div>
    <div class="rows">
      <div v-for="(l, i) in layers" :key="l" class="layer" :class="`l${i}`" :style="{ height: `${ROW - 12}px` }">{{ l }}</div>
      <div class="dot" />
      <div class="dot-label">{{ props.label }}</div>
      <div class="strong" :style="{ top: `${40 + props.stop * ROW}px` }">nobody has to remember it</div>
      <div v-if="stuck" class="stuck" :style="{ top: `${3 * ROW + 12}px` }"><i />{{ stuck }}</div>
    </div>
    <!-- Phones only: the labels beside the ladder don't fit, so they go under it as a legend. -->
    <div class="legend" aria-hidden="true"><p><b />{{ props.label }}: nobody has to remember it</p><p v-if="stuck"><i />{{ stuck }}</p></div>
  </div>
</template>

<style scoped>
.ladder { display: flex; gap: 22px; }
.axis { display: flex; flex-direction: column; justify-content: space-between; font-size: 18px; color: var(--c-slate); padding: 14px 0; }
.rows { position: relative; width: 420px; }
.layer { display: flex; align-items: center; padding: 0 22px; margin-bottom: 12px; border-radius: var(--r-md);
  font-family: var(--f-display); font-weight: 700; font-size: 23px; }
.l0 { background: var(--c-indigo); color: var(--c-canvas); }
.l1 { background: var(--c-slate); color: var(--c-canvas); }
.l2 { background: var(--c-track); }
.l3 { border: 2px dashed var(--c-border); color: var(--c-slate); }
.dot { position: absolute; top: 13px; right: -44px; width: 28px; height: 28px; border-radius: 50%; background: var(--c-sunflower); }
.dot-label { position: absolute; top: 12px; left: calc(100% + 60px); white-space: nowrap; font-size: 20px; }
.stuck { position: absolute; left: calc(100% + 16px); width: 330px; line-height: 1.2; font-size: 20px; color: var(--c-slate); display: flex; align-items: center; gap: 16px; }
.stuck i { flex: none; width: 28px; height: 28px; border-radius: 50%; border: 3px solid var(--c-slate); }
.strong { position: absolute; top: 40px; left: calc(100% + 60px); white-space: nowrap; font-size: 20px; color: var(--c-slate); }
.legend { display: none; }
.legend p { margin: 0; display: flex; gap: 12px; align-items: center; }
.legend b, .legend i { flex: none; width: 22px; height: 22px; border-radius: 50%; }
.legend b { background: var(--c-sunflower); }
.legend i { border: 3px solid var(--c-slate); }
</style>

<!-- The phone layout: VisFigure puts .vis-narrow on a 440px stage. Unscoped, because Vue's :global() drops the rest of the selector. -->
<style>
.vis-stage.vis-narrow .ladder { flex-wrap: wrap; row-gap: 18px; }
.vis-stage.vis-narrow .ladder .axis { display: none; }
.vis-stage.vis-narrow .ladder .rows { width: 380px; }
.vis-stage.vis-narrow .ladder .layer { font-size: 20px; padding: 0 14px; }
.vis-stage.vis-narrow .ladder .dot { right: -40px; }
.vis-stage.vis-narrow .ladder .dot-label, .vis-stage.vis-narrow .ladder .strong, .vis-stage.vis-narrow .ladder .stuck { display: none; }
.vis-stage.vis-narrow .ladder .legend { display: grid; gap: 10px; width: 100%; font-size: 20px; line-height: 1.25; color: var(--c-slate); }
</style>
