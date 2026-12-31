<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useClickTimeline } from '../visuals'
import cleanSound from '../clip/clean.mp3?url'
import cleanPicture from '../clip/clean.webp?url'
import noisySound from '../clip/noisy.mp3?url'
import noisyPicture from '../clip/noisy.webp?url'
import peaks from '../clip/peaks.json'

/**
 * A real clip from the benchmark for the reader to play: the picture of its sound, and what both
 * versions of Olaf make of it while it plays. The name of the piece waits until the clip is over.
 */
const SECONDS = 10, ANSWER_AT = 3.17, TOP_HZ = 3500
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})

const sounds = { noisy: ref<HTMLAudioElement | null>(null), clean: ref<HTMLAudioElement | null>(null) }
const { noisy, clean } = sounds
const playing = ref<'noisy' | 'clean' | null>(null)
const time = ref(0)
const heard = ref(false)
const shown = ref<'noisy' | 'clean'>('noisy')
let frame = 0
let turn = 0

const started = computed(() => heard.value || time.value > 0)
const found = computed(() => heard.value || time.value >= ANSWER_AT)
const visiblePeaks = computed(() => peaks.filter(([at]) => heard.value ? shown.value === 'noisy' : found.value && at <= time.value))
const before = computed(() => {
  if (heard.value) return 'No answer'
  return started.value ? 'Listening…' : ''
})
const after = computed(() => {
  if (heard.value) return 'William Tell, the finale'
  if (found.value) return 'Got it, after 3.2 seconds'
  return started.value ? 'Listening…' : ''
})

function follow() {
  time.value = playing.value ? sounds[playing.value].value?.currentTime ?? 0 : 0
  if (playing.value) frame = requestAnimationFrame(follow)
}
function stop() {
  turn += 1
  cancelAnimationFrame(frame)
  if (playing.value) sounds[playing.value].value?.pause()
  playing.value = null
  time.value = 0
}
async function toggle(which: 'noisy' | 'clean') {
  const same = playing.value === which
  stop()
  if (same) return
  const sound = sounds[which].value
  if (!sound) return
  sound.currentTime = 0
  shown.value = which
  playing.value = which
  const mine = turn
  const ifStillMine = (next: () => void) => () => { if (turn === mine) next() }
  await sound.play().then(ifStillMine(follow), ifStillMine(stop))
}
function ended() {
  heard.value = true
  stop()
}
onBeforeUnmount(stop)
</script>

<template>
  <div ref="root" class="listen">
    <div class="sound">
      <img :src="shown === 'noisy' ? noisyPicture : cleanPicture" width="1248" height="450" :alt="shown === 'noisy' ? 'The clip as a picture: time across, pitch up. A grey haze of noise, with a few bright lines of music near the bottom.' : 'The same clip without the noise: the lines of music stand out on a dark background.'">
      <i v-for="[at, hz] in visiblePeaks" :key="`${at}-${hz}`" class="peak" :style="{ left: `${at / SECONDS * 100}%`, bottom: `${hz / TOP_HZ * 100}%` }" />
      <i v-if="playing" class="now" :style="{ left: `${time / SECONDS * 100}%` }" />
    </div>
    <div class="buttons">
      <button type="button" class="play" @click="toggle('noisy')">{{ playing === 'noisy' ? 'Stop' : heard ? 'Play it again' : 'Play the clip' }}</button>
      <button v-if="heard" type="button" class="play quiet" @click="toggle('clean')">{{ playing === 'clean' ? 'Stop' : 'No noise' }}</button>
    </div>
    <dl class="answers" aria-live="polite">
      <div><dt>Olaf’s chip version, before</dt><dd>{{ before }}</dd></div>
      <div><dt>Olaf’s chip version, after</dt><dd :class="{ got: found }">{{ after }}</dd></div>
    </dl>
    <audio ref="noisy" :src="noisySound" preload="none" @ended="ended" />
    <audio ref="clean" :src="cleanSound" preload="none" @ended="stop" />
  </div>
</template>

<style scoped>
.listen { display: grid; gap: 20px; font-size: 22px; color: var(--c-indigo); }
.sound { position: relative; overflow: hidden; border-radius: 18px; background: var(--c-indigo); }
.sound img { display: block; width: 100%; height: auto; margin: 0; }
.peak { position: absolute; box-sizing: border-box; width: 22px; height: 22px; margin: 0 0 -11px -11px; border: 4px solid var(--c-accent-on-ink); border-radius: 50%; }
.now { position: absolute; top: 0; bottom: 0; width: 3px; background: var(--c-canvas); }
.buttons { display: flex; flex-wrap: wrap; gap: 14px; }
.play { min-width: 210px; height: 66px; padding: 0 30px; border: 0; border-radius: var(--r-pill); background: var(--c-sunflower); color: var(--c-on-accent); font: 700 23px/1 var(--f-sans); cursor: pointer; }
.play.quiet { border: 2.5px solid var(--c-indigo); background: transparent; color: var(--c-indigo); }
.answers { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin: 0; }
.answers div { min-height: 78px; padding-top: 12px; border-top: 2px solid var(--c-border); }
.answers dt { font-size: 20px; color: var(--c-slate); }
.answers dd { min-height: 1.25em; margin: 4px 0 0; font: 700 25px/1.25 var(--f-sans); }
</style>

<style>
.vis-stage.vis-narrow .listen .sound img { height: 250px; object-fit: fill; }
.vis-stage.vis-narrow .listen .answers { grid-template-columns: 1fr; gap: 12px; }
.vis-stage.vis-narrow .listen .play { height: 76px; flex: 1; min-width: 180px; padding: 0 16px; }
</style>
