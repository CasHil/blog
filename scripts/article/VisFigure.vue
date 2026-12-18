<script setup lang="ts">
// One visual from a deck, in the article: the component on a 980px stage scaled to the column,
// with Back and Next buttons in place of the presenter's clicks, and a line per step.
// On a phone a 980px stage would shrink the text to 6px, so a column under 600px gets a 440px
// stage with the class vis-narrow, and each visual lays itself out for that width
// (`:global(.vis-narrow)` rules in the component).
import { computed, onBeforeUnmount, onMounted, provide, ref, type Component } from 'vue'
import { STEP } from './slidev-client'

const props = defineProps<{ comp: Component; attrs: Record<string, unknown>; steps: number; labels: string[] }>()
// Open on the last step, so the figure reads finished before anyone clicks (and in the feed, in
// print, for skimmers). The buttons replay how it builds.
const step = ref(props.steps)
provide(STEP, step)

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
onBeforeUnmount(() => { ro?.disconnect(); clearTimeout(replayTimer) })

const label = computed(() => props.labels[step.value] ?? '')
const go = (d: number) => { step.value = Math.max(0, Math.min(props.steps, step.value + d)) }
let replayTimer: ReturnType<typeof setTimeout> | undefined
function forward() {
  if (step.value < props.steps) return go(1)
  step.value = 0
  clearTimeout(replayTimer)
  replayTimer = setTimeout(() => { step.value = 1 }, 450)
}
</script>

<template>
  <div class="vis-wrap">
    <div ref="outer" class="vis-outer" :style="{ height: `${height}px` }">
      <div ref="stage" class="vis-stage" :class="{ 'vis-narrow': width < 980 }" :style="{ width: `${width}px`, transform: `scale(${scale})` }">
        <component :is="comp" v-bind="attrs" />
      </div>
    </div>
    <div v-if="steps > 0" class="vis-controls">
      <button type="button" class="vis-btn" :disabled="step === 0" @click="go(-1)">Back</button>
      <p class="vis-step" aria-live="polite"><span class="vis-count">{{ step }}/{{ steps }}</span> {{ label }}</p>
      <button type="button" class="vis-btn fill" @click="forward">{{ step === steps ? 'Replay' : 'Next' }}</button>
    </div>
  </div>
</template>
