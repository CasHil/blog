<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { useClickTimeline } from '../visuals'
import PullCard from './PullCard.vue'
import { pulls, runChecks } from './pulls'
import type { Line } from './pulls'

/**
 * The reader looks for three mistakes in a pull request, next to checks that look for them too
 * and really run. The next pull request has the same three.
 */
const WRONG = 3
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})

const at = ref(0)
const looking = ref(false)
const found = ref<string[]>([])
const shown = ref(false)
const seconds = ref(0)
const hint = ref('')
const machine = ref<{ found: number, ms: number } | null>(null)
let clock = 0

const pull = computed(() => pulls[at.value])
const wrong = computed(() => pull.value.files.flatMap((file) => file.lines).filter((line) => line.wrong).map((line) => line.code))
const last = computed(() => at.value === pulls.length - 1)
const done = computed(() => shown.value || found.value.length === WRONG)
const open = computed(() => shown.value ? wrong.value : found.value)
const you = computed(() => machine.value ? `${found.value.length} of ${WRONG}, ${seconds.value} ${seconds.value === 1 ? 'second' : 'seconds'}` : '')
const checks = computed(() => {
  if (!machine.value) return ''
  const { found: n, ms } = machine.value
  return `${n} of ${WRONG}, ${ms < 1 ? 'under a millisecond' : `${Math.ceil(ms)} ms`}`
})
const say = computed(() => {
  if (!machine.value) return ''
  if (!done.value) return hint.value || 'Tap the lines that you’d send back.'
  if (last.value) return 'Nine comments, and only three different ones.'
  return at.value === 0 ? 'The agent has another one for you.' : 'The same three. And there’s one more.'
})

function stop() {
  clearInterval(clock)
  looking.value = false
}
async function start() {
  found.value = []
  shown.value = false
  seconds.value = 0
  hint.value = ''
  machine.value = runChecks(pull.value)
  looking.value = true
  clearInterval(clock)
  clock = window.setInterval(() => { seconds.value += 1 }, 1000)
  await nextTick()
  root.value?.querySelector<HTMLElement>('.pc-line.pick')?.focus()
}
function pick(line: Line) {
  if (found.value.includes(line.code)) return
  if (!line.wrong) { hint.value = line.hint ?? ''; return }
  hint.value = ''
  found.value.push(line.code)
  if (done.value) stop()
}
function giveUp() {
  shown.value = true
  stop()
}
function next() {
  at.value = last.value ? 0 : at.value + 1
  start()
}
onBeforeUnmount(stop)
</script>

<template>
  <div ref="root" class="spot">
    <PullCard :pull="pull" :by="`From an agent, ${at + 1} of ${pulls.length}`" :pick="looking" :covered="!machine" :open="open" @pick="pick">
      <p class="spot-moving">This shop is moving from one date library, <b>moment</b>, to another: <b>date-fns</b>.</p>
    </PullCard>
    <dl class="spot-score">
      <div><dt>You</dt><dd>{{ you }}</dd></div>
      <div><dt>The checks</dt><dd>{{ checks }}</dd></div>
    </dl>
    <div class="spot-row">
      <button v-if="!machine" type="button" @click="start">Open the pull request</button>
      <template v-else>
        <p aria-live="polite">{{ say }}</p>
        <button v-if="done" type="button" @click="next">{{ last ? 'Start again' : 'Open the next one' }}</button>
        <button v-else type="button" class="spot-quiet" @click="giveUp">Show me</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.spot { display: grid; gap: 20px; max-width: 800px; margin: 0 auto; font-size: 22px; color: var(--c-indigo); }
.spot-moving { margin: 0; padding: 0 26px 18px; font-size: 21px; line-height: 1.35; }
.spot-score { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin: 0; }
.spot-score div { min-height: 72px; padding-top: 10px; border-top: 2px solid var(--c-border); }
.spot-score dt { font-size: 20px; color: var(--c-slate); }
.spot-score dd { margin: 2px 0 0; font: 700 24px/1.25 var(--f-sans); }
.spot-row { display: flex; align-items: center; justify-content: space-between; gap: 14px 24px; min-height: 68px; }
.spot-row p { margin: 0; line-height: 1.35; }
.spot-row button { flex: none; height: 68px; padding: 0 30px; border: 0; border-radius: var(--r-pill); background: var(--c-sunflower); color: var(--c-on-accent); font: 700 23px/1 var(--f-sans); cursor: pointer; }
.spot-row .spot-quiet { border: 2.5px solid var(--c-indigo); background: transparent; color: var(--c-indigo); }
</style>

<style>
.vis-stage.vis-narrow .spot-moving { padding: 0 16px 16px; }
.vis-stage.vis-narrow .spot-score { gap: 16px; }
.vis-stage.vis-narrow .spot-score dd { font-size: 20px; }
.vis-stage.vis-narrow .spot-row { display: grid; justify-content: stretch; min-height: 150px; align-content: start; }
.vis-stage.vis-narrow .spot-row button { height: 76px; }
</style>
