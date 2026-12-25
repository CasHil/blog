<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/** Time from PR to merge, without and with coding agents (Chen and Stratton, 2026): 1 against 1.56. */
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => {
    tl.fromTo(q('.b0'), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power2.out' }, t)
    tl.fromTo(q('.b1'), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'power2.out' }, t + 0.2)
    enter(tl, q('.lab'), t + 0.3, { y: 0, x: -8, stagger: 0.2 })
  })
})
</script>

<template>
  <div ref="root" class="bars">
    <p class="what">Time until a pull request is merged</p>
    <div class="row"><div class="bar b0" style="width: 120px" /><span class="lab"><b class="val">1×</b> without agents</span></div>
    <div class="row"><div class="bar b1" style="width: 187px" /><span class="lab"><b class="val">1.56×</b> with agents</span></div>
  </div>
</template>

<style scoped>
.bars { display: flex; flex-direction: column; gap: 18px; padding-bottom: 30px; }
.what { margin: 0; font: 700 22px/1.3 var(--f-sans); color: var(--c-indigo); }
.row { display: flex; align-items: center; gap: 20px; }
.bar { height: 44px; border-radius: var(--r-pill); transform-origin: left center; }
.b0 { background: var(--c-indigo); }
.b1 { background: var(--c-sunflower); }
.lab { font-size: 22px; color: var(--c-slate); white-space: nowrap; }
.val { font-family: var(--f-display); font-weight: 700; color: var(--c-indigo); margin-right: 6px; }
</style>
