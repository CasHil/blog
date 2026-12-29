<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useSlideContext } from '@slidev/client'
import { useClickTimeline } from '../visuals'
import { clipsOf, type ClipName } from './clips'

const { name } = defineProps<{ name: ClipName }>()
const clips = clipsOf(name)
const { $clicks, $renderContext } = useSlideContext()
const root = ref<HTMLElement | null>(null)
const finished = ref($clicks.value > 0)
const ended = ref(false)
useClickTimeline(root, ({ step }) => step(() => {}))

const inView = (clip: HTMLVideoElement) => clip.offsetParent !== null

watch(() => $clicks.value, async (step) => {
  const plays = step > 0 && $renderContext.value === 'slide'
  finished.value = step > 0 && !plays
  ended.value = false
  await nextTick()
  for (const clip of [...(root.value?.querySelectorAll('video') ?? [])].filter(inView)) {
    if (plays) clip.play().catch(() => { finished.value = true })
    else if (clip.currentTime > 0) clip.load()
  }
})
</script>

<template>
  <div ref="root" class="clip">
    <span class="when">Before</span>
    <span class="when">After</span>
    <div v-for="c in clips" :key="c.layout" class="screen" :class="c.layout">
      <video :poster="finished ? c.end : c.start" :aria-label="c.alt" :width="c.width" :height="c.height" muted playsinline preload="none" @ended="ended = true">
        <source :src="c.mp4" type="video/mp4">
        <source :src="c.webm" type="video/webm">
      </video>
      <i v-for="place in c.marks" :key="place.left" class="mark" :class="{ on: finished || ended }" :style="place" />
    </div>
  </div>
</template>

<style scoped>
.clip { display: grid; grid-template-columns: 1fr 1fr; color: var(--c-indigo); }
.when { padding-bottom: 12px; font: 800 26px/1.2 var(--f-display); text-align: center; }
.screen { position: relative; grid-column: 1 / -1; }
video { display: block; width: 100%; height: auto; border-radius: 14px; }
.mark { position: absolute; border-radius: 6px; background: var(--c-sunflower); mix-blend-mode: multiply; transform: scaleX(0); transform-origin: left; }
.mark.on { transform: none; }
@media (prefers-reduced-motion: no-preference) {
  .mark.on { transition: transform 420ms cubic-bezier(0.32, 0.08, 0.24, 1); }
}
.narrow { display: none; }
</style>

<style>
.vis-stage.vis-narrow .clip { grid-template: 1fr 1fr / 44px 1fr; }
.vis-stage.vis-narrow .clip .when { padding: 0; align-self: center; writing-mode: vertical-rl; rotate: 180deg; }
.vis-stage.vis-narrow .clip .screen { grid-area: 1 / 2 / 3 / 3; }
.vis-stage.vis-narrow .clip .wide { display: none; }
.vis-stage.vis-narrow .clip .narrow { display: block; }
</style>
