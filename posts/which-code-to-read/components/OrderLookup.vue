<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useClickTimeline } from '../visuals'
import { YOU, YOURS, findOrder, findOrderCode, findOwnOrder, findOwnOrderCode, orders } from './orders'

const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})

const opened = ref<number[]>([])
const refused = ref<number | null>(null)
const asked = ref(YOURS)
const read = ref(false)
const checked = ref(false)
const live = ref<'no' | 'visitor' | 'done'>('no')
let timer = 0

const RULE = ' && order.customer === visitor'
const code = computed(() => {
  if (!checked.value) return [findOrderCode, '', '']
  const [before, after] = findOwnOrderCode.split(RULE)
  return [before, RULE, after]
})
const look = (number: number) => checked.value ? findOwnOrder(number, YOU) : findOrder(number)
const say = computed(() => {
  if (live.value === 'visitor') return 'It’s live. A visitor changes the number…'
  if (live.value === 'done') return checked.value ? 'They tried every number, and got nothing.' : 'They changed the number, and got everybody’s address.'
  if (refused.value) return `#${refused.value} stays shut, because it isn’t yours.`
  if (asked.value !== YOURS) return 'That one isn’t yours, and it opened anyway.'
  if (checked.value) return 'Now the code checks who’s asking.'
  return opened.value.length ? 'There’s your tea. Can this page go live?' : 'Your order is #1042. Open it.'
})

function ask(number: number) {
  asked.value = number
  refused.value = look(number) ? null : number
  if (look(number) && !opened.value.includes(number)) opened.value.push(number)
}
function putLive() {
  if (root.value && root.value.getBoundingClientRect().top < 0) root.value.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  live.value = 'visitor'
  const numbers = orders.map((o) => o.number).filter((number) => number !== YOURS || !checked.value).toReversed()
  const next = () => {
    const number = numbers.shift()
    if (number === undefined) {
      live.value = 'done'
      read.value = true
      return
    }
    ask(number)
    timer = window.setTimeout(next, 340)
  }
  timer = window.setTimeout(next, 900)
}
function startAgain() {
  live.value = 'no'
  refused.value = null
  asked.value = YOURS
  opened.value = [YOURS]
}
function toggleCheck() {
  checked.value = !checked.value
  startAgain()
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div ref="root" class="shop">
    <div class="window">
      <p class="bar"><span>teashop.example/orders/</span><b :class="{ theirs: asked !== YOURS }">{{ asked }}</b></p>
      <div class="shelf">
        <button v-for="o in orders" :key="o.number" type="button" class="parcel" :class="{ open: opened.includes(o.number), yours: o.number === YOURS, refused: refused === o.number }" :aria-expanded="opened.includes(o.number)" :aria-label="`Order ${o.number}`" @click="ask(o.number)">
          <span v-if="opened.includes(o.number)" class="slip"><b>{{ o.name }}</b><span v-for="line in o.address.split(', ')" :key="line">{{ line }}</span><span class="tea">{{ o.tea }}</span></span>
          <span class="lid" aria-hidden="true"><i class="tape" /><span class="label">#{{ o.number }}</span></span>
        </button>
      </div>
    </div>
    <p class="say" aria-live="polite">{{ say }}</p>
    <div class="next">
      <div class="code">
        <pre v-if="read"><code>{{ code[0] }}<mark>{{ code[1] }}</mark>{{ code[2] }}</code></pre>
        <button v-else type="button" class="unread" @click="read = true"><span aria-hidden="true"><i /><i /><i /></span>Read the code first</button>
      </div>
      <div class="choices">
        <button type="button" class="go" :disabled="live === 'visitor'" @click="live === 'done' ? startAgain() : putLive()">{{ live === 'done' ? 'Start again' : 'Put it live' }}</button>
        <button v-if="read" type="button" class="go quiet" :disabled="live === 'visitor'" @click="toggleCheck">{{ checked ? 'Take the check out' : 'Check who’s asking' }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.shop { scroll-margin-top: 16px; display: grid; gap: 20px; font-size: 22px; color: var(--c-indigo); }
.window { overflow: hidden; border-radius: 24px; background: #ffffff; box-shadow: 0 0 0 1.5px var(--c-border), 0 18px 44px rgb(10 29 71 / 0.1); }
.bar { margin: 0; padding: 16px 26px; border-bottom: 1.5px solid var(--c-border); font-size: 22px; line-height: 1.4; }
.bar span { color: var(--c-slate); }
.bar b { font: 800 26px/1.2 var(--f-display); font-variant-numeric: tabular-nums; }
.bar .theirs { color: #b8322a; }
.shelf { display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px; padding: 26px; }
.parcel { position: relative; height: 164px; padding: 0; border: 0; border-radius: 10px; background: #fff; box-shadow: inset 0 0 0 2px #8fb7d2; color: var(--c-indigo); font: 400 20px/1.3 var(--f-sans); text-align: left; cursor: pointer; perspective: 700px; }
.slip { display: flex; flex-direction: column; justify-content: center; height: 100%; padding: 0 16px; }
.slip b { font: 800 24px/1.25 var(--f-display); color: #b8322a; }
.slip .tea { color: var(--c-slate); }
.yours .slip b { color: inherit; }
.lid { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 10px; background: var(--c-sunflower); transform-origin: top; backface-visibility: hidden; transition: transform 560ms cubic-bezier(0.32, 0.72, 0, 1), visibility 560ms; }
.yours .lid { background: var(--c-indigo); }
.yours .tape { background: var(--c-sunflower); }
.tape { position: absolute; inset: 0 auto 0 50%; width: 34px; margin-left: -17px; background: rgb(255 255 255 / 0.7); }
.label { position: relative; padding: 7px 14px; border-radius: 6px; background: #ffffff; font: 800 26px/1.2 var(--f-display); font-variant-numeric: tabular-nums; }
.parcel:hover .lid { transform: rotateX(14deg); }
.open .lid, .parcel.open:hover .lid { transform: rotateX(105deg); visibility: hidden; }
.refused { animation: refuse 360ms ease-in-out; }
@keyframes refuse { 20%, 60% { transform: translateX(-7px); } 40%, 80% { transform: translateX(7px); } }
.say { min-height: 34px; margin: 0; font: 800 26px/1.3 var(--f-display); }
.next { display: grid; grid-template-columns: 1fr 262px; gap: 24px; }
.code { display: grid; height: 158px; overflow: hidden; border-radius: 18px; background: var(--c-indigo); color: #ffffff; }
.code pre { align-self: center; margin: 0; padding: 0 24px; font: 500 19px/1.5 var(--f-mono); white-space: pre-wrap; }
.code mark { background: none; color: var(--c-accent-on-ink); }
.unread { display: flex; align-items: center; gap: 26px; padding: 0 28px; border: 0; background: none; color: inherit; font: 700 23px/1.2 var(--f-sans); text-align: left; cursor: pointer; }
.unread span { display: grid; gap: 14px; flex: 1; }
.unread i { height: 14px; border-radius: 7px; background: rgb(255 255 255 / 0.24); }
.unread i:nth-child(1) { width: 72%; }
.unread i:nth-child(2) { width: 88%; margin-left: 8%; }
.unread i:nth-child(3) { width: 6%; }
.choices { display: grid; align-content: center; gap: 14px; }
.go { height: 68px; padding: 0 20px; border: 0; border-radius: var(--r-pill); background: var(--c-indigo); color: var(--c-canvas); font: 700 23px/1 var(--f-sans); white-space: nowrap; cursor: pointer; }
.go.quiet { background: none; color: var(--c-indigo); box-shadow: inset 0 0 0 2.5px var(--c-indigo); }
.go:disabled { opacity: 0.4; cursor: default; }
@media (prefers-reduced-motion: reduce) { .lid { transition: none; } .refused { animation: none; } }
</style>

<style>
.vis-stage.vis-narrow .shop .shelf { grid-template-columns: 1fr 1fr; gap: 12px; padding: 14px; }
.vis-stage.vis-narrow .shop .parcel { height: 128px; font-size: 19px; }
.vis-stage.vis-narrow .shop .slip { padding: 0 9px; }
.vis-stage.vis-narrow .shop .bar { padding: 14px 18px; font-size: 20px; }
.vis-stage.vis-narrow .shop .say { min-height: 68px; }
.vis-stage.vis-narrow .shop .next { grid-template-columns: 1fr; gap: 16px; }
.vis-stage.vis-narrow .shop .code { height: 196px; }
.vis-stage.vis-narrow .shop .code pre { padding: 0 18px; }
.vis-stage.vis-narrow .shop .go { height: 76px; }
.vis-stage.vis-narrow .shop .choices { align-content: start; min-height: 166px; }
</style>
