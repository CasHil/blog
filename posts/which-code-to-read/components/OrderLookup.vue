<script setup lang="ts">
import { computed, ref } from 'vue'
import { useClickTimeline } from '../visuals'
import { YOURS, findOrder, findOrderCode } from './orders'

const NEIGHBOUR = YOURS - 1
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})

const typed = ref(String(YOURS))
const asked = ref<number | null>(null)
const verdict = ref('')

const order = computed(() => asked.value === null ? undefined : findOrder(asked.value))
const leaked = computed(() => order.value !== undefined && order.value.number !== YOURS)
const say = computed(() => {
  if (asked.value === null) return 'Your order number is filled in already.'
  if (leaked.value) return 'That isn’t your order. The code never checks who’s asking.'
  if (!order.value) return 'There’s no order with that number.'
  if (verdict.value) return verdict.value
  return 'There’s your tea. Can this page go live?'
})

function find() {
  asked.value = Number(typed.value)
}
function tryNeighbour() {
  typed.value = String(NEIGHBOUR)
  find()
}
</script>

<template>
  <div ref="root" class="lookup">
    <form class="page" @submit.prevent="find">
      <label for="order-number">Order number</label>
      <div class="ask">
        <input id="order-number" v-model="typed" inputmode="numeric" autocomplete="off">
        <button type="submit">Find my order</button>
      </div>
      <dl class="order" :class="{ leaked }">
        <template v-if="order">
          <div><dt>Tea</dt><dd>{{ order.tea }}</dd></div>
          <div><dt>Name</dt><dd>{{ order.name }}</dd></div>
          <div><dt>Address</dt><dd>{{ order.address }}</dd></div>
        </template>
      </dl>
    </form>
    <div class="judge">
      <p aria-live="polite">{{ say }}</p>
      <pre v-if="leaked"><code>{{ findOrderCode }}</code></pre>
      <div v-else-if="order && !verdict" class="choice">
        <button type="button" @click="verdict = 'Approved. Here’s what happens with the number before yours.'">Approve</button>
        <button type="button" class="quiet" @click="verdict = 'Sent back. Here’s one reason to: the number before yours.'">Send it back</button>
      </div>
      <button v-else-if="verdict" type="button" @click="tryNeighbour">Try {{ NEIGHBOUR }}</button>
    </div>
  </div>
</template>

<style scoped>
.lookup { display: grid; gap: 22px; max-width: 800px; margin: 0 auto; font-size: 22px; color: var(--c-indigo); }
.page { padding: 26px 30px; border: 1.5px solid var(--c-border); border-radius: 26px; background: #fffdf7; }
.page label { display: block; margin-bottom: 8px; font-weight: 700; }
.ask { display: flex; gap: 14px; }
.ask input { box-sizing: border-box; flex: 1; min-width: 0; height: 68px; padding: 0 20px; border: 2px solid var(--c-indigo); border-radius: 14px; background: #fff; color: inherit; font: 600 24px/1 var(--f-sans); }
.lookup button { flex: none; height: 68px; padding: 0 30px; border: 0; border-radius: var(--r-pill); background: var(--c-sunflower); color: var(--c-indigo); font: 700 23px/1 var(--f-sans); cursor: pointer; }
.lookup .quiet { border: 2.5px solid var(--c-indigo); background: transparent; }
.order { box-sizing: border-box; min-height: 150px; margin: 20px 0 0; padding-left: 18px; border-left: 5px solid transparent; }
.order.leaked { border-color: #b8322a; }
.order div { display: flex; gap: 16px; line-height: 50px; }
.order dt { width: 110px; color: var(--c-slate); }
.order dd { margin: 0; font-weight: 700; }
.judge { min-height: 190px; }
.judge p { margin: 0 0 16px; font-size: 24px; line-height: 1.35; font-weight: 700; }
.judge pre { margin: 0; padding: 18px 22px; border-radius: 14px; background: #1f1d52; color: #fffdf7; font: 500 20px/1.5 var(--f-mono, monospace); white-space: pre-wrap; }
.choice { display: flex; gap: 14px; }
</style>

<style>
.vis-stage.vis-narrow .lookup .page { padding: 20px 18px; }
.vis-stage.vis-narrow .lookup .ask { display: grid; }
.vis-stage.vis-narrow .lookup button { height: 76px; }
.vis-stage.vis-narrow .lookup .order { padding-left: 12px; }
.vis-stage.vis-narrow .lookup .order div { display: grid; gap: 0; padding: 6px 0; line-height: 1.3; }
.vis-stage.vis-narrow .lookup .order { min-height: 210px; }
.vis-stage.vis-narrow .lookup .judge { min-height: 260px; }
.vis-stage.vis-narrow .lookup .judge pre { padding: 14px; font-size: 18px; }
.vis-stage.vis-narrow .lookup .choice button { padding: 0 22px; }
</style>
