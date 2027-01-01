<script setup lang="ts">
import { ref } from 'vue'
import { useClickTimeline } from '../visuals'
import PullCard from './PullCard.vue'
import { paused } from './pulls'

/** A pull request after the checks have had it: one question is left for the reader. The
 * answer is no: the plan says something else than the code. */
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})
const answer = ref('')
</script>

<template>
  <div ref="root" class="last">
    <PullCard :pull="paused" by="From an agent, on its third try">
      <ul class="last-checks"><li>No comments in the code</li><li>No new imports of moment</li><li>The tests catch planted bugs</li></ul>
      <p class="last-plan"><b>The plan:</b> people choose how long they pause.</p>
    </PullCard>
    <div class="last-row">
      <p aria-live="polite">{{ answer || 'Is this what we agreed on?' }}</p>
      <div v-if="!answer" class="last-buttons">
        <button type="button" @click="answer = 'Merged, but now everyone pauses for one month. No check could have told you.'">Yes, merge it</button>
        <button type="button" class="last-quiet" @click="answer = 'You’re right: everyone would pause for one month. No check could have told you.'">No</button>
      </div>
      <button v-else type="button" class="last-quiet" @click="answer = ''">Ask me again</button>
    </div>
  </div>
</template>

<style scoped>
.last { display: grid; gap: 20px; max-width: 800px; margin: 0 auto; color: var(--c-indigo); }
.last-checks { display: flex; flex-wrap: wrap; gap: 8px 24px; margin: 0; padding: 0 26px 18px; list-style: none; font-size: 19px; font-weight: 600; color: var(--c-indigo); }
.last-checks li { margin: 0; padding: 0; }
.last-checks li::before { content: '✓ '; }
.last-plan { margin: 0; padding: 14px 26px; border-top: 1.5px solid var(--c-border); font-size: 21px; }
.last-row { display: flex; align-items: center; justify-content: space-between; gap: 14px 24px; }
.last-row p { margin: 0; font-weight: 700; font-size: 23px; line-height: 1.35; }
.last-buttons { display: flex; gap: 12px; }
.last-row button { flex: none; height: 68px; padding: 0 28px; border: 0; border-radius: var(--r-pill); background: var(--c-indigo); color: var(--c-canvas); font: 700 22px/1 var(--f-sans); cursor: pointer; }
.last-row .last-quiet { border: 2.5px solid var(--c-indigo); background: transparent; color: var(--c-indigo); }
</style>

<style>
.vis-stage.vis-narrow .last-checks { display: grid; padding: 0 16px 16px; }
.vis-stage.vis-narrow .last-plan { padding: 12px 16px; }
.vis-stage.vis-narrow .last-row { display: grid; }
.vis-stage.vis-narrow .last-row button { height: 76px; }
</style>
