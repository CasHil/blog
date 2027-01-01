<script setup lang="ts">
import { computed, ref } from 'vue'
import { useClickTimeline } from '../visuals'
import { CHANGES, ORDER_PAGE, RULES, toRead, type Rule } from './changes'

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})
const tapped = ref(false)
const on = ref<Rule[]>(['structure', 'access', 'breaks'])
const read = computed(() => toRead(on.value))
const slots = computed(() => read.value.map((mine, i) => read.value.slice(0, i).filter((other) => other === mine).length))
const count = computed(() => read.value.filter(Boolean).length)
const missed = computed(() => CHANGES.filter((c, i) => c.touches !== undefined && !read.value[i]))
const say = computed(() => {
  if (!read.value[ORDER_PAGE]) return 'The order page went in unread, and it shows everybody’s address.'
  if (missed.value.length) return `Somebody reads the order page now, but ${missed.value.map((c) => `“${c.title}”`).join(' and ')} went in unread.`
  return 'Somebody reads the order page now, and still has to spot the mistake.'
})

function flip(id: Rule) {
  tapped.value = true
  on.value = on.value.includes(id) ? on.value.filter((other) => other !== id) : [...on.value, id]
}
</script>

<template>
  <div ref="root" class="risk" :class="{ tapped }" :style="{ '--count': count, '--tallest': Math.max(4, count, CHANGES.length - count) }">
    <p class="lead">A person reads every change that touches:</p>
    <div class="rules" role="group" aria-label="A person reads every change that touches">
      <button v-for="r in RULES" :key="r.id" type="button" :aria-pressed="on.includes(r.id)" @click="flip(r.id)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{{ r.label }}</button>
    </div>
    <p class="outcome" :class="{ bad: missed.length > 0 }" aria-live="polite">{{ say }}</p>
    <div class="lanes">
      <p class="head read">Read by a person</p>
      <p class="head straight">Only checked by machines</p>
      <p v-for="(c, i) in CHANGES" :key="c.title" class="change" :class="{ read: read[i], leak: i === ORDER_PAGE && !read[i] }" :style="{ '--slot': slots[i] }">{{ c.title }}</p>
    </div>
  </div>
</template>

<style scoped>
.risk { display: grid; gap: 24px; font-size: 22px; color: var(--c-indigo); }
.rules { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 2px solid var(--c-border); }
.rules button { display: flex; align-items: center; gap: 10px; min-height: 76px; padding: 0 8px 0 0; border: 0; background: none; color: var(--c-slate); font: 700 20px/1.2 var(--f-sans); text-align: left; cursor: pointer; }
.rules svg { flex: none; box-sizing: border-box; width: 34px; height: 34px; padding: 4px; border-radius: 10px; box-shadow: inset 0 0 0 2.5px var(--c-slate); fill: none; stroke: transparent; stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; transition: background-color 200ms; }
.rules [aria-pressed="true"] { color: var(--c-indigo); }
.rules [aria-pressed="true"] svg { background: var(--c-sunflower); box-shadow: none; stroke: var(--c-on-accent); }
.lead { margin: 0 0 -12px; font-weight: 700; }
.lanes { position: relative; height: calc(54px + var(--tallest) * 72px); }
.lanes p { position: absolute; top: 0; left: 0; box-sizing: border-box; width: 470px; margin: 0; }
.tapped .lanes { transition: height 620ms cubic-bezier(0.32, 0.72, 0, 1); }
.tapped .lanes p { transition: transform 620ms cubic-bezier(0.32, 0.72, 0, 1), background-color 400ms, color 400ms; }
.head { font: 800 26px/40px var(--f-display); }
.straight { transform: translateX(510px); }
.change { height: 62px; padding: 0 22px; border-radius: 14px; background: #ffffff; box-shadow: 0 0 0 1.5px var(--c-border), 0 6px 18px rgb(10 86 97 / 0.06); line-height: 62px; white-space: nowrap; transform: translate(510px, calc(54px + var(--slot) * 72px)); }
.change.read { background: var(--c-indigo); color: #ffffff; transform: translate(0, calc(54px + var(--slot) * 72px)); }
.change.leak { background: #fbe3dd; color: #9c271f; font-weight: 700; }
.outcome { min-height: 68px; margin: 0; font: 800 26px/1.3 var(--f-display); }
.outcome.bad { color: #b8322a; }
@media (prefers-reduced-motion: reduce) { .tapped .lanes, .tapped .lanes p { transition: none; } }
</style>

<style>
.vis-stage.vis-narrow .risk .rules { grid-template-columns: 1fr 1fr; padding-bottom: 10px; }
.vis-stage.vis-narrow .risk .lanes { height: 560px; }
.vis-stage.vis-narrow .risk .lanes p { width: 100%; }
.vis-stage.vis-narrow .risk .straight { transform: translateY(calc(62px + var(--count) * 72px)); }
.vis-stage.vis-narrow .risk .change { padding: 0 18px; transform: translateY(calc(112px + (var(--count) + var(--slot)) * 72px)); }
.vis-stage.vis-narrow .risk .change.read { transform: translateY(calc(48px + var(--slot) * 72px)); }
.vis-stage.vis-narrow .risk .outcome { min-height: 102px; }
</style>
