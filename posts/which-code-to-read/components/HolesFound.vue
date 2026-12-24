<script setup lang="ts">
import { ref } from 'vue'
import { useClickTimeline } from '../visuals'
import { FOUND, HOLES } from './readers'

const spoken = FOUND.map((people, found) => `${people} developers found ${found}`).join(', ')
const TALLEST = Math.max(...FOUND)
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => {
    FOUND.forEach((_, found) => {
      tl.fromTo(q(`.found-${found} .person`), { opacity: 0, y: -26 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out', stagger: 0.05 }, t + found * 0.12)
    })
    tl.fromTo(q('.nobody'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, t + 1.2)
  })
}, { maxTravel: 2 })
</script>

<template>
  <div ref="root" class="holes">
    <div class="stacks" role="img" :aria-label="spoken">
      <div v-for="(people, found) in FOUND" :key="found" class="stack" :class="[`found-${found}`, { none: found === 0 }]">
        <span class="crowd" :style="{ '--rows': TALLEST }" aria-hidden="true"><svg v-for="n in people" :key="n" class="person" viewBox="0 0 40 44"><circle cx="20" cy="11" r="9" /><path d="M3 43c0-12 7-20 17-20s17 8 17 20z" /></svg></span>
        <span v-if="people" class="people">{{ people }}</span>
        <b class="number">{{ found }}</b>
      </div>
      <p class="nobody">Nobody found<br>six or seven</p>
    </div>
    <p class="axis">security holes found, out of {{ HOLES }}</p>
  </div>
</template>

<style scoped>
.holes { display: grid; gap: 12px; color: var(--c-indigo); font-size: 22px; }
.stacks { position: relative; display: grid; grid-template-columns: repeat(8, 1fr); gap: 14px; }
.stack { display: grid; justify-items: center; grid-template-rows: 1fr 34px 56px; }
.crowd { display: flex; flex-direction: column-reverse; align-items: center; gap: 4px; height: calc(var(--rows) * 48px); }
.person { width: 40px; height: 44px; fill: var(--c-indigo); }
.none .person { fill: #b8322a; }
.people { grid-row: 2; font-weight: 700; line-height: 34px; }
.none .people { color: #b8322a; }
.number { grid-row: 3; justify-self: stretch; border-top: 3px solid var(--c-indigo); font: 800 30px/53px var(--f-display); text-align: center; }
.nobody { position: absolute; right: 0; bottom: 116px; width: calc(25% - 4px); margin: 0; color: var(--c-slate); line-height: 1.3; text-align: center; }
.axis { margin: 0; color: var(--c-slate); text-align: center; }
</style>

<style>
.vis-stage.vis-narrow .holes .stacks { gap: 6px; }
.vis-stage.vis-narrow .holes .crowd { height: calc(var(--rows) * 40px); }
.vis-stage.vis-narrow .holes .person { width: 33px; height: 36px; }
.vis-stage.vis-narrow .holes .nobody { width: 116px; }
</style>
