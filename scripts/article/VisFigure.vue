<script setup lang="ts">
// One visual from a deck, in the article: the component on a 980px stage scaled to the column,
// with Back and Next buttons in place of the presenter's clicks, and a line per step.
import { computed, onBeforeUnmount, onMounted, provide, ref, type Component } from 'vue'
import { STEP } from './slidev-client'

const props = defineProps<{ comp: Component; attrs: Record<string, unknown>; steps: number; labels: string[] }>()
const step = ref(0)
provide(STEP, step)

const outer = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)
const scale = ref(1)
const height = ref(0)
let ro: ResizeObserver | undefined
function fit() {
  if (!outer.value || !stage.value) return
  scale.value = Math.min(1, outer.value.clientWidth / 980)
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
</script>

<template>
  <div class="vis-wrap">
    <div ref="outer" class="vis-outer" :style="{ height: `${height}px` }">
      <div ref="stage" class="vis-stage" :style="{ transform: `scale(${scale})` }">
        <component :is="comp" v-bind="attrs" />
      </div>
    </div>
    <div v-if="steps > 0" class="vis-controls">
      <button type="button" class="vis-btn" :disabled="step === 0" @click="go(-1)">Back</button>
      <p class="vis-step" aria-live="polite"><span class="vis-count">{{ step }}/{{ steps }}</span> {{ label }}</p>
      <button type="button" class="vis-btn fill" :disabled="step === steps" @click="go(1)">{{ step === 0 ? 'Start' : 'Next' }}</button>
    </div>
  </div>
</template>
