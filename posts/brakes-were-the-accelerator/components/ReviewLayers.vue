<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Matt Pocock's three review layers, cheapest first. Each panel shows the same twelve PRs as they
 * reach that layer: solid dots are the problems still left, faint ones were caught earlier. One panel per click. An illustration.
 */
const panels = [
  { name: 'Checks', cost: 'cost computer time', left: 12, count: '12 problems arrive' },
  { name: 'AI reviewer', cost: 'costs tokens', left: 6, count: '6 are left' },
  { name: 'You', cost: 'costs your attention', left: 2, count: '2 are left' },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  q('.panel').forEach((p, i) => step(t => {
    enter(tl, p, t, { x: -18, y: 0 })
    if (i > 0) enter(tl, q(`.arrow-${i}`), t, { x: -10, y: 0 })
  }))
})
</script>

<template>
  <div ref="root" class="layers">
    <template v-for="(p, i) in panels" :key="p.name">
      <div v-if="i > 0" class="arrow" :class="`arrow-${i}`">→</div>
      <div class="panel" :class="{ you: i === 2 }">
        <div class="dots">
          <span v-for="d in 12" :key="d" class="d" :class="{ gone: d > p.left }" />
        </div>
        <div class="count">{{ p.count }}</div>
        <div class="name">{{ p.name }}</div>
        <div class="cost">{{ p.cost }}</div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.layers { display: flex; align-items: center; gap: 14px; }
.panel { flex: 1; min-width: 236px; padding: 24px 24px 20px; border-radius: 22px; background: var(--c-track); }
.panel.you { background: var(--c-indigo); color: var(--c-canvas); }
.dots { display: grid; grid-template-columns: repeat(4, 26px); gap: 12px; margin-bottom: 22px; }
.d { width: 26px; height: 26px; border-radius: 50%; background: var(--c-indigo); }
.you .d { background: var(--c-accent-on-ink); }
.d.gone { background: transparent; border: 3px solid var(--c-border); }
.you .d.gone { background: transparent; border-color: rgba(255, 255, 255, 0.22); }
.count { font-size: 20px; margin-bottom: 6px; }
.name { font-family: var(--f-display); font-weight: 800; font-size: 24px; }
.cost { font-size: 20px; color: var(--c-slate); }
.you .cost { color: var(--c-haze); }
.arrow { font-size: 30px; color: var(--c-slate); }
/* Phones: the three panels stack, cheapest on top, each a row of dots beside its words. */
</style>

<!-- The phone layout: VisFigure puts .vis-narrow on a 440px stage. Unscoped, because Vue's :global() drops the rest of the selector. -->
<style>
.vis-stage.vis-narrow .layers { flex-direction: column; align-items: stretch; gap: 6px; }
.vis-stage.vis-narrow .layers .panel { width: auto; display: grid; grid-template-columns: auto 1fr; column-gap: 22px; padding: 18px 20px; }
.vis-stage.vis-narrow .layers .dots { grid-row: span 3; margin: 0; grid-template-columns: repeat(4, 22px); gap: 9px; }
.vis-stage.vis-narrow .layers .d { width: 22px; height: 22px; }
.vis-stage.vis-narrow .layers .arrow { transform: rotate(90deg); align-self: center; line-height: 1; font-size: 26px; }
</style>
