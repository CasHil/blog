<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Three review comments we recognise from agent PRs (examples, not a count), each a stack of identical cards: the same words, again.
 * `only` shows one comment (the one an act starts from). Without it, one stack per click from `at`.
 */
const all = [
  { id: 'comments', on: 'on a code comment', text: 'Remove this comment, it doesn’t do anything.', act: 'a lint rule' },
  { id: 'readme', on: 'on a file the agent changed unasked', text: 'Why is this file in this PR?', act: 'a human' },
  { id: 'tests', on: 'on a test the agent added', text: 'Do we really need this test?', act: 'better CI' },
]
const props = withDefaults(defineProps<{ only?: string; at?: number; showAct?: boolean }>(), { at: 1, showAct: false })
const items = props.only ? all.filter(c => c.id === props.only) : all

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  q('.stack').forEach(stack => step(t => {
    const cards = [...stack.querySelectorAll('.card')].reverse() as HTMLElement[]
    enter(tl, cards, t, { y: -16, stagger: 0.12, duration: 0.3 })
    const act = stack.querySelector('.act') as HTMLElement | null
    if (act) enter(tl, act, t + 0.3, { y: 0, x: -10 })
  }))
}, { from: props.at })
</script>

<template>
  <div ref="root" class="comments" :class="{ single: only }">
    <div v-for="c in items" :key="c.id" class="stack">
      <div class="pile">
        <div v-for="n in 3" :key="n" class="card" :class="`c${n}`">
          <span class="who">a review comment {{ c.on }}</span>
          <span class="text">{{ c.text }}</span>
        </div>
      </div>
      <div v-if="showAct" class="act">{{ c.act }}</div>
    </div>
  </div>
</template>

<style scoped>
.comments { display: flex; flex-direction: column; gap: 14px; }
.stack { display: flex; align-items: center; gap: 28px; }
.pile { position: relative; width: 640px; height: 84px; }
.single .pile { width: 640px; height: 96px; }
.card { position: absolute; left: 0; right: 0; top: 0; height: 66px; padding: 10px 22px; border-radius: var(--r-md);
  background: #fff; border: 1.5px solid var(--c-border); display: flex; flex-direction: column; justify-content: center; }
.single .card { height: 84px; }
.c2 { top: 7px; left: 9px; right: -9px; }
.c3 { top: 14px; left: 18px; right: -18px; }
.c1 { z-index: 3; } .c2 { z-index: 2; } .c3 { z-index: 1; }
.c2, .c3 { background: var(--c-track); }
.who { font-size: 18px; color: var(--c-slate); line-height: 1.1; }
.text { font-size: 23px; line-height: 1.25; color: var(--c-indigo); }
.single .text { font-size: 27px; }
.act { font-family: var(--f-display); font-weight: 800; font-size: 24px; padding: 4px 16px; border-radius: var(--r-pill); background: var(--c-sunflower); }
</style>
