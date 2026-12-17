<script setup lang="ts">
import { ref } from 'vue'
import { pop, useClickTimeline } from '../visuals'

/** One CI job then, twenty-five now: the 25x from Anthropic's post as blocks. Fills on click `at`. */
const props = withDefaults(defineProps<{ at?: number }>(), { at: 1 })
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => pop(tl, q('.now .b'), t, { stagger: 0.03, duration: 0.35 }))
}, { from: props.at })
</script>

<template>
  <div ref="root" class="ci">
    <div class="col">
      <div class="then"><span class="b one" /></div>
      <div class="lbl">six months earlier</div>
    </div>
    <div class="col">
      <div class="now"><span v-for="i in 25" :key="i" class="b" /></div>
      <div class="lbl">now</div>
    </div>
  </div>
</template>

<style scoped>
.ci { display: flex; align-items: flex-end; gap: 56px; }
.col { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.then { height: 230px; display: flex; align-items: flex-end; }
.now { display: grid; grid-template-columns: repeat(5, 38px); gap: 10px; }
.b { display: block; width: 38px; height: 38px; border-radius: 8px; background: var(--c-indigo); }
.now .b { background: var(--c-sunflower); }
.lbl { font-size: 20px; color: var(--c-slate); }
</style>
