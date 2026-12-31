<script setup lang="ts">
import { computed, ref } from 'vue'
import { useClickTimeline } from '../visuals'
import noise from '../clip/noisy.webp?url'
import found from '../clip/found.json'

const SONG = 30, CLIP = 10, TOP_HZ = 3500
type Spot = number[]
const dots = (spots: Spot[], seconds: number) => spots.map(([t, hz]) => `M${(t / seconds * 100).toFixed(2)} ${(100 - hz / TOP_HZ * 100).toFixed(1)}h0`).join('')
const lines = (prints: Spot[][], seconds: number) => prints.map((print) => `M${print.map(([t, hz]) => `${(t / seconds * 100).toFixed(2)} ${(100 - hz / TOP_HZ * 100).toFixed(1)}`).join('L')}`).join('')
const matched = { clip: found.twins.map(([i]) => found.clip[i]), song: found.twins.map(([, i]) => found.song[i]) }
const prints = { clip: found.prints.map((print) => print.map((i) => found.clip[i])), song: found.prints.map((print) => found.twins.filter(([clip]) => print.includes(clip)).map(([, song]) => found.song[song])) }
const EXAMPLE = 3
const place = computed(() => `${found.at / SONG * 100}%`)

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  const show = (selector: string, t: number, duration = 0.5) => tl.fromTo(q(selector), { autoAlpha: 0 }, { autoAlpha: 1, duration }, t)
  step((t) => {
    show('.clip .all', t)
    tl.fromTo(q('.noise'), { opacity: 1 }, { opacity: 0, duration: 0.8 }, t + 0.4)
  })
  step((t) => {
    show('.example', t)
    show('.print', t + 0.8)
  })
  step((t) => {
    show('.where', t + 1, 0.3)
    tl.fromTo(q('.clip'), { left: '0%' }, { left: place.value, duration: 1, ease: 'power2.inOut' }, t)
    show('.match', t + 1, 0.3)
  })
}, { maxTravel: 1.4 })
</script>

<template>
  <div ref="root" class="fingerprint">
    <p class="name">The finale in the index, its first 30 seconds</p>
    <svg class="strip" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="The song as dots: time across, pitch up. The dots that are also in the clip lie together, 14 seconds in.">
      <path class="dot all" :d="dots(found.song, SONG)" />
      <path class="print" :d="lines(prints.song, SONG)" />
      <path class="dot match" :d="dots(matched.song, SONG)" />
      <path class="example" :d="lines([prints.song[EXAMPLE]], SONG)" />
      <path class="example corner" :d="dots(prints.song[EXAMPLE], SONG)" />
    </svg>
    <p class="name">The clip with noise, 10 seconds</p>
    <div class="lane">
      <p class="where" :style="{ width: place }">14 seconds in</p>
      <div class="clip strip">
        <img class="noise" :src="noise" width="1248" height="450" alt="">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="The clip as dots. Almost half of them are in the song at the same place.">
          <path class="dot all" :d="dots(found.clip, CLIP)" />
          <path class="print" :d="lines(prints.clip, CLIP)" />
          <path class="dot match" :d="dots(matched.clip, CLIP)" />
          <path class="example" :d="lines([prints.clip[EXAMPLE]], CLIP)" />
          <path class="example corner" :d="dots(prints.clip[EXAMPLE], CLIP)" />
        </svg>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fingerprint { display: grid; gap: 12px; color: var(--c-indigo); }
.name { margin: 0; font-size: 19px; font-weight: 600; }
.strip { display: block; width: 100%; height: 190px; background: var(--c-indigo); }
.lane { position: relative; height: 190px; }
.clip { position: absolute; top: 0; left: 48.07%; width: 33.333%; overflow: hidden; }
.where { position: absolute; left: 0; bottom: 0; box-sizing: border-box; margin: 0; padding-right: 14px; text-align: right; font-size: 19px; font-weight: 700; }
.noise { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; }
.clip svg { position: absolute; inset: 0; width: 100%; height: 100%; }
path { fill: none; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.dot { stroke: #8d9096; stroke-width: 5px; }
.match { stroke: var(--c-accent-on-ink); stroke-width: 6.5px; }
.print { stroke: #c9cace; stroke-width: 1.5px; }
.example { stroke: var(--c-canvas); stroke-width: 2.5px; }
.corner { stroke-width: 10px; }
</style>

<style>
.vis-stage.vis-narrow .fingerprint .strip, .vis-stage.vis-narrow .fingerprint .lane { height: 170px; }
.vis-stage.vis-narrow .fingerprint .dot { stroke-width: 3.4px; }
.vis-stage.vis-narrow .fingerprint .match { stroke-width: 4.6px; }
.vis-stage.vis-narrow .fingerprint .print { stroke-width: 1.2px; }
.vis-stage.vis-narrow .fingerprint .corner { stroke-width: 7px; }
</style>
