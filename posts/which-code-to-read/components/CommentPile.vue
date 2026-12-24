<script setup lang="ts">
import { ref } from 'vue'
import { useClickTimeline } from '../visuals'

const GROUPS = [
  { id: 'better', size: 165, label: '29%', what: 'ways to improve the code' },
  { id: 'defect', size: 78, label: '14%', what: 'a defect, 5 comments about security' },
  { id: 'rest', size: 327, label: '57%', what: 'everything else, such as questions' },
]
const SECURITY = 5
const SPREAD = 3
const COLUMNS = 14
const MIXED = 211
const group = GROUPS.flatMap((g) => Array.from({ length: g.size }, (_, i) => ({ id: g.id, i })))
const dots = group.map((_, i) => group[i * MIXED % group.length]).map((dot, i) => ({ ...dot, key: i, security: dot.id === 'defect' && dot.i % SPREAD === 0 && dot.i < SECURITY * SPREAD }))
const byGroup = GROUPS.map((g) => ({ ...g, dots: dots.filter((d) => d.id === g.id).toSorted((a, b) => a.i - b.i) }))

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  const every = q('.dot')
  const pile = q('.pile')[0]
  const place = (el: HTMLElement) => {
    const key = Number(el.dataset.key)
    const per = Math.round(Math.sqrt(570 * pile.offsetWidth / pile.offsetHeight))
    const [w, h] = [pile.offsetWidth / per, pile.offsetHeight / Math.ceil(570 / per)]
    return { x: (key % per + 0.5) * w - el.offsetWidth / 2, y: (Math.floor(key / per) + 0.5) * h - el.offsetHeight / 2 }
  }
  const home = (el: HTMLElement) => {
    const tower = el.parentElement ?? pile
    return { x: tower.offsetLeft + el.offsetLeft, y: tower.offsetTop + el.offsetTop }
  }
  const from = every.map((el) => ({ x: place(el).x - home(el).x, y: place(el).y - home(el).y }))
  step(t => {
    tl.fromTo(every, { x: (i) => from[i].x, y: (i) => from[i].y }, { x: 0, y: 0, duration: 0.9, ease: 'power3.inOut', stagger: { amount: 0.5, from: 'random' } }, t)
    tl.fromTo(q('.sorted'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, t + 1.1)
  })
  step(t => {
    tl.fromTo(q('.dot.security'), { backgroundColor: '#f2b705', scale: 1 }, { backgroundColor: '#b8322a', scale: 1.5, duration: 0.5, ease: 'back.out(3)', stagger: 0.12 }, t)
    tl.fromTo(q('.dot:not(.security)'), { opacity: 1 }, { opacity: 0.55, duration: 0.5 }, t)
  })
}, { maxTravel: 2 })
</script>

<template>
  <div ref="root" class="comments">
    <div class="pile" aria-hidden="true">
      <div v-for="g in byGroup" :key="g.id" class="tower" :style="{ '--columns': COLUMNS }">
        <i v-for="d in g.dots" :key="d.key" class="dot" :class="[g.id, { security: d.security }]" :data-key="d.key" />
      </div>
    </div>
    <div class="labels">
      <p v-for="g in GROUPS" :key="g.id" class="sorted"><b>{{ g.label }}</b> {{ g.what }}</p>
    </div>
  </div>
</template>

<style scoped>
.comments { display: grid; gap: 18px; font-size: 22px; color: var(--c-indigo); }
.pile { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); align-items: end; gap: 36px; height: 452px; }
.tower { display: grid; grid-template-columns: repeat(var(--columns), 1fr); gap: 4px; justify-items: center; }
.dot { width: 14px; height: 14px; border-radius: 50%; background: #b5ab90; }
.dot.better { background: var(--c-indigo); }
.dot.defect { background: var(--c-sunflower); }
.dot.security { background: #b8322a; }
.labels { display: grid; grid-template-columns: repeat(3, 1fr); gap: 36px; }
.labels p { min-height: 96px; margin: 0; padding-top: 14px; border-top: 2px solid var(--c-border); line-height: 1.3; }
.labels b { display: block; font: 800 34px/1.2 var(--f-display); }
</style>

<style>
.vis-stage.vis-narrow .comments .pile { gap: 14px; height: 272px; }
.vis-stage.vis-narrow .comments .labels { gap: 14px; }
.vis-stage.vis-narrow .comments .tower { gap: 2px; }
.vis-stage.vis-narrow .comments .dot { width: 7px; height: 7px; }
.vis-stage.vis-narrow .comments .labels p { min-height: 170px; font-size: 20px; }
</style>
