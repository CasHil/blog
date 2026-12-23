<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useSlideContext } from '@slidev/client'
import { useClickTimeline } from '../visuals'
import beforeMp4 from '../proof/before.mp4?url'
import beforeWebm from '../proof/before.webm?url'
import beforeStart from '../proof/before-start.webp?url'
import beforeEnd from '../proof/before-end.webp?url'
import afterMp4 from '../proof/after.mp4?url'
import afterWebm from '../proof/after.webm?url'
import afterStart from '../proof/after-start.webp?url'
import afterEnd from '../proof/after-end.webp?url'

/** The comment Doubletake wrote about the new tea shop, with its two clips. Step 1 plays them once. */
const takes = [
  { id: 'before', head: 'Before: holds', webm: beforeWebm, mp4: beforeMp4, start: beforeStart, end: beforeEnd, alt: 'Clip of the old tea shop on a phone. The browser presses Pay €17 and the page says “Thank you for your order”. It ends on a green bar: You can still pay.' },
  { id: 'after', head: "After: doesn't hold", webm: afterWebm, mp4: afterMp4, start: afterStart, end: afterEnd, alt: 'Clip of the new tea shop on a phone. The browser presses Pay €17 and the basket stays on the screen. It ends on a red bar: the click timed out after five seconds.' },
]
const { $clicks, $renderContext } = useSlideContext()
const root = ref<HTMLElement | null>(null)
const finished = ref($clicks.value > 0)
useClickTimeline(root, ({ step }) => step(() => {}))
const clips = () => [...(root.value?.querySelectorAll('video') ?? [])]

watch(() => $clicks.value, async (step) => {
  const plays = step > 0 && $renderContext.value === 'slide'
  finished.value = step > 0 && !plays
  await nextTick()
  for (const clip of clips()) {
    if (plays) clip.play().catch(() => { finished.value = true })
    else if (clip.currentTime > 0) clip.load()
  }
})
</script>

<template>
  <div ref="root" class="comment">
    <p class="by"><b>Doubletake</b> commented</p>
    <div class="body">
      <p class="total">❌ 0 of 1 criteria pass, 1 fail</p>
      <p class="name">❌ 1. You can still pay: fail</p>
      <p class="steps"><code>Given / (phone)</code> <code>When click "Pay €17"</code> <code>Then see "Thank you for your order"</code></p>
      <div class="caution">
        <p class="label">Caution</p>
        <p>Click "Pay €17": locator.click: Timeout 5000ms exceeded.</p>
      </div>
      <div class="takes">
        <div v-for="t in takes" :key="t.id" class="take">
          <p class="head">{{ t.head }}</p>
          <video :poster="finished ? t.end : t.start" :aria-label="t.alt" width="390" height="904" muted playsinline preload="none">
            <source :src="t.webm" type="video/webm">
            <source :src="t.mp4" type="video/mp4">
          </video>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.comment { max-width: 800px; margin: 4px auto 10px; border: 1.5px solid #d1d9e0; border-radius: 10px; background: #fff; color: #1f2328; font: 21px/1.5 -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif; overflow: hidden; }
.comment p { margin: 0; }
.by { padding: 12px 24px; border-bottom: 1.5px solid #d1d9e0; background: #f6f8fa; color: #59636e; }
.by b { color: #1f2328; }
.body { display: grid; gap: 16px; padding: 22px 24px 26px; }
.comment .total { padding-bottom: 10px; border-bottom: 1.5px solid #d1d9e0; font-size: 27px; font-weight: 600; }
.name { font-size: 23px; font-weight: 600; }
.steps { display: flex; flex-wrap: wrap; gap: 8px; }
.steps code { padding: 2px 9px; border-radius: 6px; background: #eff1f3; color: inherit; font: 18px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.caution { padding: 4px 18px; border-left: 5px solid #cf222e; }
.label { color: #cf222e; font-weight: 600; }
.takes { display: grid; grid-template-columns: 1fr 1fr; border: 1.5px solid #d1d9e0; }
.take { display: grid; grid-row: span 2; grid-template-rows: subgrid; min-width: 0; padding: 12px; text-align: center; }
.take + .take { border-left: 1.5px solid #d1d9e0; }
.head { padding-bottom: 12px; font-weight: 600; }
.take video { display: block; width: 100%; max-width: 280px; height: auto; margin: 0 auto; border: 1px solid #d1d9e0; }
</style>

<style>
.vis-stage.vis-narrow .comment .body { padding: 18px 14px; }
.vis-stage.vis-narrow .comment .take { padding: 10px 8px; }
</style>
