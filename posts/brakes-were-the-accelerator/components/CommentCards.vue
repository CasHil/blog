<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * Three review comments from agent PRs (examples, not a count). Each card shows the line the
 * comment is on and the comment itself. The cards behind it are only drawn, so the "again and
 * again" is visual: the words are in the page once.
 * `only` shows one comment (the one an act starts from). Without it, one card per click from `at`.
 * `showAct` starts with all three and adds the brake each comment needs, one per click: the brake
 * joins the card and the pile behind it goes away, because nobody writes that comment again.
 */
const all = [
  { id: 'comments', file: 'users.ts', code: '// loop over the users', text: 'Remove this comment, it doesn’t do anything.', act: 'A lint rule', how: 'It refuses comments, so names and tests have to explain the code.' },
  { id: 'library', file: 'arrival.ts', code: "import moment from 'moment'", text: 'Why moment again? We’re moving to date-fns.', act: 'A banned import', how: 'Import moment and the build stops.' },
  { id: 'tests', file: 'retry.test.ts', code: 'expect(retry()).toBeDefined()', text: 'Do we really need this test?', act: 'Mutation tests', how: 'They show which bugs your tests miss.' },
]
const props = withDefaults(defineProps<{ only?: string; at?: number; showAct?: boolean }>(), { at: 1, showAct: false })
const items = props.only ? all.filter(c => c.id === props.only) : all

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  q('.row').forEach(row => step(t => {
    if (!props.showAct) return enter(tl, row, t, { y: -16, duration: 0.35 })
    tl.fromTo(row.querySelectorAll('.again'), { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -7, duration: 0.3 }, t)
    enter(tl, row.querySelector('.act') as HTMLElement, t + 0.2, { y: 0, x: -10 })
  }))
}, { from: props.at })
</script>

<template>
  <div ref="root" class="comments" :class="{ single: only, acts: showAct }">
    <div v-for="c in items" :key="c.id" class="row">
      <div class="again far" />
      <div class="again" />
      <div class="card">
        <div class="said">
          <div class="code"><span class="file">{{ c.file }}</span><code>{{ c.code }}</code></div>
          <p class="text">{{ c.text }}</p>
        </div>
        <div v-if="showAct" class="slot"><div class="act"><strong>{{ c.act }}</strong><span>{{ c.how }}</span></div></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.comments { display: flex; flex-direction: column; gap: 22px; padding: 0 0 18px; }
.row { position: relative; width: 600px; }
.acts .row { width: 100%; }
.card, .again { border-radius: var(--r-md); border: 1.5px solid var(--c-border); }
.card { position: relative; display: flex; overflow: hidden; background: #fff; }
.again { position: absolute; inset: 7px 9px -8.5px; background: var(--c-track); }
.again.far { inset: 14px 18px -15.5px; }
.said { box-sizing: border-box; padding: 12px 20px 14px; }
.acts .said { flex: 0 0 57%; }
.code { display: flex; align-items: baseline; gap: 14px; margin-bottom: 4px; font-size: 17px; color: var(--c-slate); }
.file { white-space: nowrap; }
.code code { font-family: var(--f-mono); font-size: 17px; color: var(--c-indigo); background: var(--c-track); padding: 1px 8px; border-radius: var(--r-sm); white-space: nowrap; }
.text { margin: 0; text-wrap: balance; font-size: 24px; line-height: 1.25; color: var(--c-indigo); font-weight: 600; }
.single .text { font-size: 28px; }
.slot { flex: 1; display: flex; background: var(--c-track); }
.act { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 2px; padding: 10px 20px 12px; background: var(--c-sunflower); color: var(--c-on-accent); font-size: 18px; line-height: 1.3; text-wrap: balance; }
.act strong { color: inherit; font-family: var(--f-display); font-weight: 800; font-size: 24px; line-height: 1.2; }
</style>

<!-- The phone layout: VisFigure puts .vis-narrow on a 440px stage, where the brake sits under the
     comment. Unscoped, because Vue's :global() drops the rest of the selector. -->
<style>
.vis-stage.vis-narrow .comments .row { width: 100%; }
.vis-stage.vis-narrow .comments .card { flex-direction: column; }
.vis-stage.vis-narrow .comments .code { flex-direction: column; gap: 4px; }
.vis-stage.vis-narrow .comments { gap: 30px; }
</style>
