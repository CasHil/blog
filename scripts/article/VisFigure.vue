<script setup lang="ts">
// One visual from a deck, in the article: the component on a 980px stage scaled to the column,
// playing its steps by itself when it scrolls into view. Only a figure that says stepping helps
// (`buttons:` in post.md) gets Back and Next in place of the presenter's clicks, and a line per step.
// On a phone a 980px stage would shrink the text to 6px, so a column under 600px gets a 440px
// stage with the class vis-narrow, and each visual lays itself out for that width
// (`:global(.vis-narrow)` rules in the component).
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, type Component } from 'vue'
import { RENDER, STEP } from './slidev-client'

const props = defineProps<{ comp: Component; attrs: Record<string, unknown>; steps: number; buttons: boolean; labels: string[] }>()
// Open on the last step, so the figure reads finished before anyone clicks (and in the feed, in
// print, for skimmers).
const step = ref(props.steps)
provide(STEP, step)
const render = ref('slide')
provide(RENDER, render)

const outer = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const NARROW = 600
const scale = ref(1)
const height = ref(0)
const width = ref(980)
let ro: ResizeObserver | undefined
function fit() {
  if (!outer.value || !stage.value) return
  const col = outer.value.clientWidth
  width.value = col < NARROW ? 440 : 980
  scale.value = Math.min(1, col / width.value)
  height.value = stage.value.offsetHeight * scale.value
}
onMounted(() => {
  ro = new ResizeObserver(fit)
  if (outer.value) ro.observe(outer.value)
  if (stage.value) ro.observe(stage.value)
  fit()
})
onBeforeUnmount(() => ro?.disconnect())

const label = computed(() => props.labels[step.value] ?? '')
const go = (d: number) => { step.value = Math.max(0, Math.min(props.steps, step.value + d)) }
// Next on the last step starts over: straight to step 0, the way the figure looks before its
// first click, without playing every step backwards on the way there.
async function forward() {
  if (step.value < props.steps) return go(1)
  render.value = 'reset'
  step.value = 0
  await nextTick()
  render.value = 'slide'
}

// Without buttons: the first time at least half of the figure (or half of the window) is in view it
// goes back to the start and plays through, once. With reduced motion it stays finished.
const PAUSE = 1500
let watcher: IntersectionObserver | undefined
let timer = 0
function playOn() {
  if (step.value >= props.steps) return
  go(1)
  timer = window.setTimeout(playOn, PAUSE)
}
async function play() {
  await forward()
  timer = window.setTimeout(playOn, 500)
}
onMounted(() => {
  if (props.buttons || !props.steps || !outer.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  watcher = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < 0.5 && entry.intersectionRect.height < innerHeight / 2) return
    watcher?.disconnect()
    play()
  }, { threshold: [0.1, 0.25, 0.5, 0.75] })
  watcher.observe(outer.value)
})
onBeforeUnmount(() => { watcher?.disconnect(); clearTimeout(timer) })
</script>

<template>
  <div class="vis-wrap" :data-step="step">
    <div ref="outer" class="vis-outer" :style="{ height: `${height}px` }">
      <div ref="stage" class="vis-stage" :class="{ 'vis-narrow': width < 980 }" :style="{ width: `${width}px`, transform: `scale(${scale})` }">
        <component :is="comp" v-bind="attrs" />
      </div>
    </div>
    <div v-if="buttons" class="vis-controls">
      <button type="button" class="vis-btn" :disabled="step === 0" @click="go(-1)">Back</button>
      <p class="vis-step">
        <span v-for="i in steps + 1" :key="i" :class="{ off: i - 1 !== step }" aria-hidden="true"><span class="vis-count">{{ i - 1 }}/{{ steps }}</span> {{ labels[i - 1] }}</span>
        <span class="vis-said" aria-live="polite">{{ step }}/{{ steps }} {{ label }}</span>
      </p>
      <button type="button" class="vis-btn fill" @click="forward">
        <span class="vis-labels"><span :class="{ off: step === steps }">Next</span><span :class="{ off: step < steps }">Start over</span></span>
      </button>
    </div>
  </div>
</template>
