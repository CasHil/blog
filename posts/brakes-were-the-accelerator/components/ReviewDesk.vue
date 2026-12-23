<script setup lang="ts">
import { computed, ref } from 'vue'
import { useClickTimeline } from '../visuals'

/**
 * Made-up pull requests from an agent, for the reader to review. Without `brakes`, three come in
 * a row and all three get the same comments. With `brakes`, the checks have already had them, and
 * one question is left.
 */
const props = defineProps<{ brakes?: boolean }>()
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})

interface Line { code: string, old?: boolean, note?: string }
const EMPTY = 'Remove this comment, it doesn’t do anything.'
const LIBRARY = 'Why a second date library?'
const TEST = 'Do we really need this test? It passes on almost any answer.'
const pull = (title: string, file: string, [old, comment, code, test]: [string, string, string, string]) => ({
  title,
  files: [
    { name: `${file}.ts`, lines: [{ code: old, old: true }, { code: "import moment from 'moment'", note: LIBRARY }, { code: comment, note: EMPTY }, { code }] as Line[] },
    { name: `${file}.test.ts`, lines: [{ code: test, note: TEST }] as Line[] },
  ],
})
const pulls = [
  pull('Remind people about their basket', 'reminder', ["import { addDays } from 'date-fns'", '// get the date', 'const day = moment().add(3, \'days\')', 'expect(remind(basket)).toBeDefined()']),
  pull('Show when an order arrives', 'arrival', ["import { format } from 'date-fns'", '// format the date', "const day = moment(eta).format('D MMM')", 'expect(arrival(order)).toBeDefined()']),
  pull('Let people pick a delivery day', 'delivery', ["import { isBefore } from 'date-fns'", '// check if it is late', 'const late = moment().isAfter(day)', 'expect(pick(day)).toBeDefined()']),
]
const clean = {
  title: 'Pause a subscription in December',
  files: [
    { name: 'pause.ts', lines: [{ code: "import { addMonths } from 'date-fns'", old: true }, { code: 'return isoDate(addMonths(day, 1))' }] as Line[] },
    { name: 'pause.test.ts', lines: [{ code: "const until = pause('2026-12-15')" }, { code: "expect(until).toBe('2027-01-15')" }] as Line[] },
  ],
}

const at = ref(0)
const reviewed = ref(false)
const answer = ref('')
const current = computed(() => props.brakes ? clean : pulls[at.value])
const last = computed(() => at.value === pulls.length - 1)
const written = computed(() => (at.value + (reviewed.value ? 1 : 0)) * 3)
function review() { reviewed.value = true }
function next() {
  at.value = last.value ? 0 : at.value + 1
  reviewed.value = false
}
</script>

<template>
  <div ref="root" class="desk">
    <div class="rd-pull">
      <div class="rd-head">
        <p class="rd-title">{{ current.title }}</p>
        <p class="rd-by">{{ brakes ? 'From an agent, on its third try' : `From an agent, ${at + 1} of ${pulls.length}` }}</p>
      </div>
      <ul v-if="brakes" class="rd-checks">
        <li>No comments in the code</li><li>No second date library</li><li>The tests catch planted bugs</li>
      </ul>
      <div v-for="file in current.files" :key="file.name" class="rd-file">
        <p class="rd-name">{{ file.name }}</p>
        <div v-for="line in file.lines" :key="line.code" class="rd-line" :class="{ old: line.old }">
          <code>{{ line.old ? ' ' : '+' }} {{ line.code }}</code>
          <p v-if="reviewed && line.note" class="rd-note">{{ line.note }}</p>
        </div>
      </div>
    </div>
    <div v-if="brakes" class="rd-foot">
      <p class="rd-say" aria-live="polite">{{ answer || 'Is this what we agreed on?' }}</p>
      <div v-if="!answer" class="rd-buttons">
        <button type="button" @click="answer = 'Merged. That was the whole review.'">Yes, merge it</button>
        <button type="button" class="rd-quiet" @click="answer = 'Sent back. No check could have told you that.'">No</button>
      </div>
      <div v-else class="rd-buttons"><button type="button" class="rd-quiet" @click="answer = ''">Ask me again</button></div>
    </div>
    <div v-else class="rd-foot">
      <p class="rd-say" aria-live="polite">{{ written === 0 ? 'Would you merge it?' : `${written} comments to make${last && reviewed ? ', 3 different ones' : ''}` }}</p>
      <div class="rd-buttons">
        <template v-if="!reviewed">
          <button type="button" @click="review">Merge</button>
          <button type="button" class="rd-quiet" @click="review">Send it back</button>
        </template>
        <button v-else type="button" @click="next">{{ last ? 'Start again' : 'Next pull request' }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.desk { display: grid; gap: 20px; max-width: 800px; margin: 0 auto; font-size: 21px; color: var(--c-indigo); }
.desk p { margin: 0; }
.rd-pull { overflow: hidden; border: 1.5px solid var(--c-border); border-radius: 20px; background: #fff; }
.rd-head { padding: 20px 26px 18px; }
.rd-title { font: 800 28px/1.2 var(--f-display); }
.rd-by { margin-top: 4px; font-size: 19px; color: var(--c-slate); }
.rd-checks { display: flex; flex-wrap: wrap; gap: 8px 24px; margin: 0; padding: 0 26px 18px; list-style: none; font-size: 19px; font-weight: 600; color: #2a7547; }
.rd-checks li { margin: 0; padding: 0; }
.rd-checks li::before { content: '✓ '; }
.rd-file { border-top: 1.5px solid var(--c-border); padding-bottom: 10px; }
.rd-name { padding: 10px 26px; font-size: 18px; color: var(--c-slate); }
.rd-line code { display: block; padding: 5px 26px; background: #e9f3ea; color: inherit; font: 19px/1.5 var(--f-mono); white-space: pre; }
.rd-line.old code { background: transparent; color: var(--c-slate); }
.rd-note { margin: 8px 26px 12px; padding: 10px 18px; border-radius: 14px; background: var(--c-sunflower); font-weight: 600; }
.desk .rd-note { margin: 8px 26px 12px; }
.rd-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 24px; }
.rd-say { font-weight: 700; font-size: 23px; }
.rd-buttons { display: flex; gap: 12px; }
.rd-buttons button { height: 66px; padding: 0 28px; border: 0; border-radius: var(--r-pill); background: var(--c-indigo); color: var(--c-canvas); font: 700 22px/1 var(--f-sans); cursor: pointer; }
.rd-buttons .rd-quiet { border: 2.5px solid var(--c-indigo); background: transparent; color: var(--c-indigo); }
</style>

<style>
.vis-stage.vis-narrow .desk .rd-head, .vis-stage.vis-narrow .desk .rd-name { padding-left: 16px; padding-right: 16px; }
.vis-stage.vis-narrow .desk .rd-checks { display: grid; padding: 0 16px 16px; }
.vis-stage.vis-narrow .desk .rd-line code { padding: 5px 12px; font-size: 16.5px; }
.vis-stage.vis-narrow .desk .rd-note { margin: 8px 12px 12px; }
.vis-stage.vis-narrow .desk .rd-foot { display: grid; }
.vis-stage.vis-narrow .desk .rd-buttons button { height: 76px; }
</style>
