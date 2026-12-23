<script setup lang="ts">
import { ref } from 'vue'
import TeaShop from '../shop/TeaShop.vue'
import { enter, useClickTimeline } from '../visuals'

/** The same check on the old and the new shop. Step 1: the browser presses Pay. Step 2: what it got. */
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step((t) => tl.fromTo(q('.press'), { autoAlpha: 0, scale: 2 }, { autoAlpha: 1, scale: 1, duration: 0.45 }, t))
  step((t) => {
    tl.to(q('.old .press, .old .basket'), { autoAlpha: 0, duration: 0.15 }, t)
    enter(tl, q('.after'), t + 0.15, { y: 0, duration: 0.25 })
    enter(tl, q('.verdict'), t + 0.35, { y: 0, scale: 0.8, duration: 0.3, stagger: 0.5 })
  })
})
</script>

<template>
  <div ref="root" class="shops">
    <div class="old">
      <p class="side">Old shop</p>
      <div class="stack">
        <TeaShop><span class="after">Thank you for your order</span></TeaShop>
        <span class="press" />
      </div>
      <p class="verdict">✓ You can still pay</p>
    </div>
    <div class="new">
      <p class="side">New shop</p>
      <div class="stack">
        <TeaShop glow="covers" />
        <span class="press" />
      </div>
      <p class="verdict bad">✕ The click never arrives</p>
    </div>
  </div>
</template>

<style scoped>
.shops { display: flex; justify-content: center; gap: 70px; padding: 6px 0 10px; font-size: 22px; color: var(--c-indigo); }
.side { margin: 0 0 10px; font-weight: 700; }
.stack { position: relative; }
.after { display: block; }
.press { position: absolute; left: 172px; bottom: 50px; width: 36px; height: 36px; box-sizing: border-box; border: 5px solid #fff; border-radius: 50%; background: #b8322a; box-shadow: 0 0 0 3px #b8322a; }
.verdict { margin: 16px 0 0; padding: 12px 18px; border-radius: var(--r-pill); background: #2a7547; color: #fff; font-weight: 700; text-align: center; }
.verdict.bad { background: #b8322a; }
</style>

<style>
.vis-stage.vis-narrow .shops { flex-direction: column; align-items: center; gap: 34px; }
</style>
