<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/** A grid of cells, `filled` of them in the accent colour. Fills on click `at`, row by row. */
const props = withDefaults(defineProps<{ total?: number; filled: number; cols?: number; at?: number; cell?: number }>(),
  { total: 100, cols: 10, at: 1, cell: 22 })

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => enter(tl, q('.on'), t, { y: 0, scale: 0.3, duration: 0.25, stagger: 0.014 }))
}, { from: props.at })
</script>

<template>
  <div ref="root" class="waffle" :style="{ gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gap: `${Math.round(cell / 4)}px` }">
    <div v-for="i in total" :key="i" class="cell" :style="{ width: `${cell}px`, height: `${cell}px` }">
      <div v-if="i <= filled" class="on" />
    </div>
  </div>
</template>

<style scoped>
.waffle { display: grid; }
.cell { position: relative; border-radius: 5px; background: var(--c-track); }
.on { position: absolute; inset: 0; border-radius: 5px; background: var(--c-sunflower); }
</style>
