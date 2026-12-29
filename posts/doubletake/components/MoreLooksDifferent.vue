<script setup lang="ts">
import { ref } from 'vue'
import { useClickTimeline } from '../visuals'
import before from '../proof/dark-letters-close-up-before.webp'
import after from '../proof/dark-letters-close-up-after.webp'
import results from '../proof/results.json'

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})
const [passed, more] = results.clips['dark-letters'].headline.split(/(?<=, )/)
const SIDES = [
  { when: 'Before', picture: before, alt: 'Close-up of “€20 each” in white on blue.' },
  { when: 'After', picture: after, alt: 'Close-up of “€20 each” in dark blue on blue, hard to read.' },
]
</script>

<template>
  <div ref="root" class="more">
    <p class="headline">{{ passed }}<b>{{ more }}</b></p>
    <div v-for="{ when, picture, alt } in SIDES" :key="when" class="side">
      <span>{{ when }}</span>
      <img :src="picture" :alt="alt" width="440" height="145">
    </div>
  </div>
</template>

<style scoped>
.more { display: grid; grid-template-columns: 1fr 1fr; gap: 24px 16px; color: var(--c-indigo); }
.headline { grid-column: 1 / -1; margin: 0; font: 500 26px/1.35 var(--f-sans); }
.headline b { font: 800 30px/1.25 var(--f-display); }
.side { display: grid; gap: 12px; }
.side span { font: 800 26px/1.2 var(--f-display); text-align: center; }
.side img { display: block; width: 100%; height: auto; border-radius: 14px; }
</style>

<style>
.vis-stage.vis-narrow .more { grid-template-columns: 1fr; gap: 14px; }
.vis-stage.vis-narrow .more .headline { margin-bottom: 8px; }
.vis-stage.vis-narrow .more .headline b { display: block; }
.vis-stage.vis-narrow .more .side { grid-template-columns: 44px 1fr; gap: 0; }
.vis-stage.vis-narrow .more .side span { align-self: center; writing-mode: vertical-rl; rotate: 180deg; }
</style>
