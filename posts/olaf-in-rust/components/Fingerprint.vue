<script setup lang="ts">
import { ref } from 'vue'
import { enter, useClickTimeline } from '../visuals'

/**
 * An illustration of how Olaf recognises a clip, with made-up peaks: a 30-second song in the
 * index and a 10-second clip from 12 s in. Step 1: the loudest points (peaks). Step 2: three
 * peaks make one fingerprint. Step 3: the clip slides to the one offset where its fingerprints
 * line up with the song's. No sunflower: that colour means the Rust port in this post.
 */
const SONG = 30, CLIP = 10, AT = 12, H = 70
type P = { t: number; f: number }
const T = (...ps: [number, number][]) => ps.map(([t, f]) => ({ t, f }))
// Hand-placed so each fingerprint reads as a triangle. Hits are in the clip's window.
const hits = [T([13, 20], [14.2, 48], [15.6, 30]), T([16.4, 55], [17.6, 36], [18.9, 58]), T([19.6, 16], [20.6, 42], [21.5, 26])]
const others = [T([2, 15], [3.2, 45], [4.6, 28]), T([7, 52], [8.3, 22], [9.6, 40]), T([24, 30], [25.4, 58], [26.8, 16]), T([27.6, 44], [28.8, 24], [29.4, 55])]
const loose = T([0.8, 35], [5.6, 58], [6.2, 10], [10.8, 30], [11.4, 56], [15.2, 9], [22.8, 48], [23.2, 10])
const peaks = [...hits.flat(), ...others.flat(), ...loose]
const tri = (ps: P[]) => ps.map(p => `${p.t * 10},${H - p.f}`).join(' ')
const clipTris = hits
const otherTris = others
const noise = T([13.8, 62], [18.2, 8])
const clipPeaks = [...hits.flat(), ...T([15.2, 9]), ...noise]
const local = (p: P) => ({ x: (p.t - AT) * 10, y: H - p.f })

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => enter(tl, q('.peak'), t, { y: 0, scale: 0.2, duration: 0.25, stagger: 0.01 }))
  step(t => {
    enter(tl, q('.tri.other'), t, { y: 0, duration: 0.3 })
    enter(tl, q('.tri.hit'), t + 0.1, { y: 0, duration: 0.3, stagger: 0.08 })
  })
  step(t => {
    tl.fromTo(q('.clipbox'), { left: '0%' }, { left: `${(AT / SONG) * 100}%`, duration: 0.8, ease: 'power2.inOut' }, t)
    enter(tl, q('.band, .found'), t + 0.7, { y: 0, duration: 0.3 })
  })
})
</script>

<template>
  <div ref="root" class="fp">
    <p class="lab">A 30-second song in the index</p>
    <svg class="song" :viewBox="`0 0 ${SONG * 10} ${H}`">
      <rect class="frame" x="0" y="0" :width="SONG * 10" :height="H" />
      <rect class="band" :x="AT * 10" y="0" :width="CLIP * 10" :height="H" />
      <polygon v-for="(g, i) in otherTris" :key="`o${i}`" class="tri other" :points="tri(g)" />
      <polygon v-for="(g, i) in clipTris" :key="`h${i}`" class="tri hit" :points="tri(g)" />
      <circle v-for="(p, i) in peaks" :key="i" class="peak" :cx="p.t * 10" :cy="H - p.f" r="2.6" />
    </svg>
    <div class="cliprow">
      <div class="clipbox">
        <svg class="clip" :viewBox="`0 0 ${CLIP * 10} ${H}`">
          <rect class="frame" x="0" y="0" :width="CLIP * 10" :height="H" />
          <polygon v-for="(g, i) in clipTris" :key="i" class="tri hit"
            :points="g.map(p => `${local(p).x},${local(p).y}`).join(' ')" />
          <circle v-for="(p, i) in clipPeaks" :key="i" class="peak" :cx="local(p).x" :cy="local(p).y" r="2.6" />
        </svg>
      </div>
    </div>
    <p class="lab">10 seconds from a microphone, with noise <span class="found">· 3 fingerprints agree: 12 s into the song</span></p>
    <p class="axis">Across: time. Up: pitch. Each dot is a peak, each triangle one fingerprint.</p>
  </div>
</template>

<style scoped>
.fp { display: flex; flex-direction: column; gap: 10px; padding-bottom: 6px; }
.lab { margin: 0; font-size: 19px; color: var(--c-indigo); }
.found { font-weight: 700; }
.axis { margin: 4px 0 0; font-size: 17px; color: var(--c-slate); }
svg { display: block; width: 100%; height: auto; overflow: visible; }
.cliprow { position: relative; height: 0; padding-bottom: calc(100% * 70 / 300); }
.clipbox { position: absolute; top: 0; width: calc(100% / 3); left: 40%; }
.frame { fill: var(--c-track); }
.band { fill: color-mix(in srgb, var(--c-indigo) 12%, transparent); }
.peak { fill: var(--c-slate); }
.tri { stroke-width: 1.4; stroke-linejoin: round; }
.tri.other { fill: none; stroke: var(--c-haze); }
.tri.hit { fill: color-mix(in srgb, var(--c-indigo) 18%, transparent); stroke: var(--c-indigo); }
</style>

<style>
.vis-stage.vis-narrow .fp .lab { font-size: 18px; }
.vis-stage.vis-narrow .fp .found { display: block; }
.vis-stage.vis-narrow .fp .axis { font-size: 16px; }
.vis-stage.vis-narrow .fp .peak { r: 3.6px; }
</style>
