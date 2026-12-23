<script setup lang="ts">
// One visual from a deck, in the article: the component on a 980px stage scaled to the column,
// playing its steps by itself when it scrolls into view. A figure that says stepping helps
// (`buttons:` in post.md) also lists its steps under it: the list follows along while the figure
// plays, and tapping a line plays that step again.
// On a phone a 980px stage would shrink the text to 6px, so a column under 600px gets a 440px
// stage with the class vis-narrow, and each visual lays itself out for that width
// (`:global(.vis-narrow)` rules in the component).
import { nextTick, onBeforeUnmount, onMounted, provide, ref, type Component } from 'vue'
import { RENDER, STEP } from './slidev-client'

const props = defineProps<{ comp: Component; attrs: Record<string, unknown>; steps: number; buttons: boolean; labels: string[] }>()
// Finished until it is known to play: with reduced motion and in print it stays that way.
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

// Jumps to a step without animating there.
async function show(to: number) {
  render.value = 'reset'
  step.value = to
  await nextTick()
  render.value = 'slide'
  await nextTick()
}

// Below the window the figure waits at its start, so the reader never sees it finished first and
// then starting over. Once half of it (or half of the window) is in view it plays through, once.
const PAUSE = 1500
// With a line to read at every step.
const PAUSE_READING = 2800
let watcher: IntersectionObserver | undefined
let timer = 0
function playOn() {
  if (step.value >= props.steps) return
  step.value += 1
  timer = window.setTimeout(playOn, props.buttons ? PAUSE_READING : PAUSE)
}
function stop() {
  watcher?.disconnect()
  clearTimeout(timer)
}
async function play() {
  if (step.value > 0) await show(0)
  timer = window.setTimeout(playOn, 500)
}
// A tapped line plays its own step, from the end of the step before it.
async function playStep(s: number) {
  stop()
  if (step.value !== s - 1) await show(s - 1)
  step.value = s
}
function finish() {
  stop()
  void show(props.steps)
}
onMounted(() => {
  if (!props.steps || !outer.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  watcher = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && entry.boundingClientRect.top > 0 && step.value > 0) void show(0)
    if (entry.intersectionRatio < 0.5 && entry.intersectionRect.height < innerHeight / 2) return
    watcher?.disconnect()
    void play()
  }, { threshold: [0, 0.1, 0.25, 0.5, 0.75] })
  watcher.observe(outer.value)
  addEventListener('beforeprint', finish)
})
onBeforeUnmount(() => { stop(); removeEventListener('beforeprint', finish) })
</script>

<template>
  <div class="vis-wrap" :data-step="step">
    <div ref="outer" class="vis-outer" :style="{ height: `${height}px` }">
      <div ref="stage" class="vis-stage" :class="{ 'vis-narrow': width < 980 }" :style="{ width: `${width}px`, transform: `scale(${scale})` }">
        <component :is="comp" v-bind="attrs" />
      </div>
    </div>
    <ol v-if="buttons" class="vis-steps">
      <li v-for="i in steps" :key="i">
        <button type="button" class="vis-btn" :aria-current="i === step ? 'step' : undefined" @click="playStep(i)">
          <span class="vis-num" aria-hidden="true">{{ i }}</span><span>{{ labels[i] }}</span>
        </button>
      </li>
    </ol>
  </div>
</template>
