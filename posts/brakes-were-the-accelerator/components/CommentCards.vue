<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Three review comments from agent PRs (examples, not a count). Each card shows the line the
 * comment is on and the comment itself. The cards behind it are drawn with box-shadow, so the
 * "again and again" is only visual: the words are in the page once.
 * `only` shows one comment (the one an act starts from). Without it, one card per click from `at`.
 * `showAct` adds the brake each comment needs.
 */
const all = [
  { id: 'comments', file: 'users.ts', code: '// loop over the users', text: 'Remove this comment, it doesn’t do anything.', act: 'a lint rule' },
  { id: 'library', file: 'package.json', code: '+ "moment": "^2.30.1"', text: 'Why a second date library?', act: 'a decision' },
  { id: 'tests', file: 'retry.test.ts', code: 'expect(MAX_RETRIES).toBe(3)', text: 'Do we really need this test?', act: 'mutation tests' },
]
const props = withDefaults(defineProps<{ only?: string; at?: number; showAct?: boolean }>(), { at: 1, showAct: false })
const items = props.only ? all.filter(c => c.id === props.only) : all

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  q('.row').forEach(row => step(t => {
    enter(tl, row.querySelector('.card') as HTMLElement, t, { y: -16, duration: 0.35 })
    const act = row.querySelector('.act') as HTMLElement | null
    if (act) enter(tl, act, t + 0.3, { y: 0, x: -10 })
  }))
}, { from: props.at })
</script>

<template>
  <div ref="root" class="comments" :class="{ single: only }">
    <div v-for="c in items" :key="c.id" class="row">
      <div class="card">
        <div class="code"><span class="file">{{ c.file }}</span><code>{{ c.code }}</code></div>
        <p class="text">{{ c.text }}</p>
      </div>
      <div v-if="showAct" class="act">{{ c.act }}</div>
    </div>
  </div>
</template>

<style scoped>
.comments { display: flex; flex-direction: column; gap: 22px; padding: 0 18px 18px 0; }
.row { display: flex; align-items: center; gap: 36px; }
.card { width: 600px; flex: none; padding: 12px 20px 14px; border-radius: var(--r-md); background: #fff; border: 1.5px solid var(--c-border);
  box-shadow: 7px 7px 0 -1.5px var(--c-track), 7px 7px 0 0 var(--c-border), 14px 14px 0 -1.5px var(--c-track), 14px 14px 0 0 var(--c-border); }
.code { display: flex; align-items: baseline; gap: 14px; margin-bottom: 4px; font-size: 17px; color: var(--c-slate); }
.file { white-space: nowrap; }
.code code { font-family: var(--f-mono); font-size: 17px; color: var(--c-indigo); background: var(--c-track); padding: 1px 8px; border-radius: var(--r-sm); white-space: nowrap; }
.text { margin: 0; font-size: 24px; line-height: 1.25; color: var(--c-indigo); font-weight: 600; }
.single .text { font-size: 28px; }
.act { font-family: var(--f-display); font-weight: 800; font-size: 24px; padding: 4px 18px; border-radius: var(--r-pill); background: var(--c-sunflower); white-space: nowrap; }
/* In an article on a phone (VisFigure's narrow stage, 440px): the card fills the width and the
   brake sits under it. */
</style>

<!-- The phone layout: VisFigure puts .vis-narrow on a 440px stage. Unscoped, because Vue's :global() drops the rest of the selector. -->
<style>
.vis-stage.vis-narrow .comments .row { flex-direction: column; align-items: flex-start; gap: 12px; }
.vis-stage.vis-narrow .comments .card { width: 100%; }
.vis-stage.vis-narrow .comments .code { flex-direction: column; gap: 4px; }
.vis-stage.vis-narrow .comments { gap: 30px; }
</style>
