<script setup lang="ts">
import { ref } from 'vue'

/** The tea shop of demo/, small enough for a figure. The glow really covers the button. */
withDefaults(defineProps<{ glow?: 'none' | 'covers' | 'lets-through', live?: boolean, bare?: boolean }>(), { glow: 'none' })
const teas = [['Sencha, 100 g', '€9'], ['Assam, 100 g', '€8']]
const bought = ref(false)
</script>

<template>
  <div class="shop">
    <div v-if="glow !== 'none'" class="glow" :class="glow" />
    <div class="basket" :class="{ gone: bought, bare }">
      <p class="title">{{ bare ? '' : 'Your basket' }}</p>
      <p v-for="[tea, price] in teas" :key="tea" class="tea"><span>{{ bare ? '' : tea }}</span><span>{{ bare ? '' : price }}</span></p>
      <button v-if="live" type="button" class="pay" :disabled="bought" @click="bought = true">Pay €17</button>
      <span v-else class="pay">Pay €17</span>
    </div>
    <p class="thanks" role="status"><slot>{{ bought ? 'Thank you for your order' : '' }}</slot></p>
  </div>
</template>

<style scoped>
.shop { position: relative; box-sizing: border-box; width: 380px; height: 430px; padding: 30px 28px; overflow: hidden; border: 1.5px solid var(--c-border); border-radius: 26px; background: #fffdf7; color: var(--c-indigo); font-size: 21px; }
.basket.gone { visibility: hidden; }
.title { margin: 0 0 14px; font: 800 30px/1.2 var(--f-display); }
.tea { display: flex; justify-content: space-between; margin: 0; padding: 14px 0; border-bottom: 1.5px solid var(--c-border); }
.bare .title, .bare .tea span { height: 30px; border-radius: 6px; background: var(--c-border); }
.bare .title { width: 170px; }
.bare .tea span { width: 130px; }
.bare .tea span + span { width: 40px; }
.pay { position: absolute; inset: auto 28px 30px; box-sizing: border-box; height: 76px; border: 0; border-radius: var(--r-pill); background: var(--c-sunflower); color: inherit; font: 700 23px/76px var(--f-sans); text-align: center; cursor: pointer; }
span.pay { cursor: default; }
.thanks { position: absolute; inset: 160px 28px auto; margin: 0; font: 800 30px/1.25 var(--f-display); text-align: center; }
.glow { position: absolute; z-index: 1; inset: auto 0 0; height: 220px; background: linear-gradient(transparent, #f2994a59); }
.lets-through { pointer-events: none; }
</style>
