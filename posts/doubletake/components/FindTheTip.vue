<script setup lang="ts">
import { ref } from 'vue'
import { useClickTimeline } from '../visuals'
import { LINES, LOOKED_FOR, hasIt } from './bill'

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})
const passes = LINES.some(hasIt)
const found = ref(false)
const say = ref('Click or tap where you see it.')

function look(line: typeof LINES[number]) {
  if (found.value) return
  found.value = hasIt(line)
  say.value = found.value ? 'This is where the check found it.' : `${line.price} is for the ${line.name.toLowerCase()}.`
}
function showMe() {
  LINES.filter(hasIt).forEach(look)
}
</script>

<template>
  <div ref="root" class="find">
    <div class="ask">
      <p class="ask-title">Add a 10% tip</p>
      <p class="check"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 7" /></svg>{{ passes ? 'Passed' : 'Failed' }}: the page says “{{ LOOKED_FOR }}”</p>
    </div>
    <div class="bill" :class="{ found }">
      <button v-for="line in LINES" :key="line.name" type="button" class="line" @click="look(line)">
        <span>{{ line.name }}</span>
        <b v-if="hasIt(line)"><mark>{{ LOOKED_FOR }}</mark><i>{{ line.price.slice(LOOKED_FOR.length) }}</i></b>
        <b v-else>{{ line.price }}</b>
      </button>
    </div>
    <div class="row">
      <p aria-live="polite">{{ say }}</p>
      <button v-if="!found" type="button" class="show" @click="showMe">Show me</button>
    </div>
  </div>
</template>

<style scoped>
.find { display: grid; gap: 22px; max-width: 660px; margin: 0 auto; color: var(--c-indigo); font-size: 24px; }
.find p { margin: 0; }
.ask { display: grid; gap: 6px; }
.ask-title { font: 800 34px/1.2 var(--f-display); }
.check { display: flex; align-items: center; gap: 10px; color: var(--c-indigo); font-weight: 700; }
.check svg { flex: none; width: 28px; height: 28px; fill: none; stroke: currentColor; stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; }
.bill { padding: 12px 0; border-radius: 22px; background: #ffffff; box-shadow: 0 1px 0 var(--c-border), 0 14px 40px -18px rgb(18 57 44 / 0.28); }
.line { display: flex; justify-content: space-between; align-items: baseline; box-sizing: border-box; width: 100%; min-height: 62px; padding: 14px 30px; border: 0; background: none; color: inherit; font: 500 24px/1.4 var(--f-sans); text-align: left; cursor: pointer; }
.line b { font-weight: 600; font-variant-numeric: tabular-nums; }
.line:last-child { margin-top: 10px; padding: 16px 30px 18px; font: 800 42px/1.2 var(--f-display); }
.line:last-child b { font-weight: inherit; }
.line mark { position: relative; margin-right: 3px; z-index: 0; background: none; color: inherit; }
.line mark::before { content: ''; position: absolute; z-index: -1; inset: -3px 0 -3px -5px; border-radius: 8px; background: var(--c-sunflower); transform: scaleX(0); transform-origin: left; }
.line i { font-style: normal; }
.found .line { cursor: default; }
.found .line mark { color: var(--c-on-accent); }
.found mark::before { transform: none; }
.found .line i { opacity: 0.45; }
.row { display: flex; align-items: center; justify-content: space-between; gap: 24px; min-height: 66px; line-height: 1.35; }
.show { flex: none; height: 66px; padding: 0 32px; border: 0; border-radius: var(--r-pill); background: var(--c-indigo); color: var(--c-canvas); font: 700 23px/1 var(--f-sans); cursor: pointer; }
@media (prefers-reduced-motion: no-preference) {
  .line mark::before { transition: transform 420ms cubic-bezier(0.32, 0.08, 0.24, 1); }
  .line i { transition: opacity 300ms 200ms; }
  .line mark { transition: color 300ms 200ms; }
}
</style>

<style>
.vis-stage.vis-narrow .find .line { min-height: 76px; padding-inline: 22px; }
.vis-stage.vis-narrow .find .row { min-height: 76px; gap: 16px; }
.vis-stage.vis-narrow .find .show { height: 76px; padding: 0 26px; }
</style>
