<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Two real checks from cashil.dev, each on the old and the new version of the site. Step 1: both
 * pass on the new version. Step 2: the first one passes on the old version too. Step 3: so only the
 * second one shows a change.
 */
const checks = [
  {
    text: 'Education page: see “Delft University of Technology”',
    old: { page: 'Education', line: 'Delft University of Technology', found: true },
    now: { page: 'Education', line: 'Delft University of Technology', found: true },
    verdict: 'Proves nothing',
  },
  {
    text: 'Click the master’s row: see “Debugging the Divide”',
    old: { page: 'Home', line: 'The click does nothing', found: false },
    now: { page: 'Education', line: 'Debugging the Divide', found: true },
    verdict: 'Shows the change',
  },
]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step((t) => enter(tl, q('.now .mark'), t, { y: 0, scale: 0.6, duration: 0.3, stagger: 0.35 }))
  step((t) => enter(tl, q('.old .mark'), t, { y: 0, scale: 0.6, duration: 0.3, stagger: 0.35 }))
  step((t) => enter(tl, q('.verdict'), t, { y: 0, x: -8, duration: 0.3, stagger: 0.35 }))
})
</script>

<template>
  <div ref="root" class="takes">
    <div v-for="(c, i) in checks" :key="i" class="check">
      <p class="text">{{ c.text }}</p>
      <div class="row">
        <div v-for="side in (['old', 'now'] as const)" :key="side" class="version" :class="side">
          <p class="side">{{ side === 'old' ? 'Old version' : 'New version' }}</p>
          <div class="window">
            <span class="page">{{ c[side].page }}</span>
            <span class="line" :class="{ found: c[side].found }">{{ c[side].line }}</span>
            <span class="mark" :class="{ bad: !c[side].found }">{{ c[side].found ? '✓' : '✕' }}</span>
          </div>
        </div>
        <span class="verdict" :class="{ counts: i === 1 }">{{ c.verdict }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.takes { display: flex; flex-direction: column; gap: 34px; padding: 6px 0 10px; color: var(--c-indigo); font-size: 19px; }
.text { margin: 0 0 12px; font-weight: 700; font-size: 21px; }
.row { display: grid; grid-template-columns: 1fr 1fr 190px; align-items: end; gap: 20px; }
.side { margin: 0 0 6px; font-size: 17px; color: var(--c-slate); }
.window { position: relative; display: flex; flex-direction: column; gap: 10px; height: 104px; padding: 14px 18px; border: 1.5px solid var(--c-border); border-radius: 10px; background: #fffdf7; }
.page { font-size: 17px; color: var(--c-slate); }
.line { align-self: flex-start; }
.line.found { padding: 2px 8px; margin-left: -8px; border-radius: 5px; background: #fbe6a2; font-weight: 600; }
.mark { position: absolute; top: -14px; right: -10px; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: #2a7547; color: #fff; font-weight: 800; }
.mark.bad { background: #b8322a; }
.verdict { justify-self: start; align-self: center; margin-top: 28px; padding: 8px 16px; border-radius: var(--r-pill); background: #e9e4d6; font-weight: 700; white-space: nowrap; }
.verdict.counts { background: var(--c-sunflower); }
</style>

<style>
.vis-stage.vis-narrow .takes .row { grid-template-columns: 1fr; gap: 12px; }
.vis-stage.vis-narrow .takes .text { font-size: 19px; }
.vis-stage.vis-narrow .takes .version { display: grid; grid-template-columns: 74px 1fr; align-items: center; }
.vis-stage.vis-narrow .takes .side { margin: 0; line-height: 1.25; }
.vis-stage.vis-narrow .takes .window { height: 84px; gap: 4px; padding: 12px 14px; font-size: 18px; }
.vis-stage.vis-narrow .takes .mark { top: 21px; right: 12px; }
.vis-stage.vis-narrow .takes .verdict { margin: 0 0 0 74px; font-size: 18px; }
</style>
