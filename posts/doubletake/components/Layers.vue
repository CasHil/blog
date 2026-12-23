<script setup lang="ts">
import { ref } from 'vue'
import TeaShop from '../shop/TeaShop.vue'
import { EASE, enter, useClickTimeline } from '../visuals'

/** The shop seen from the side. Step 1: the glow lifts off the page. Step 2: a press lands on it. */
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step((t) => {
    tl.fromTo(q('.scene'), { rotationX: 0, rotationZ: 0, scale: 1, y: 0 }, { rotationX: 54, rotationZ: -36, scale: 0.86, y: -36, duration: 0.8, ease: EASE.move }, t)
    tl.fromTo(q('.sheet'), { z: 0, borderColor: 'rgba(200, 110, 30, 0)' }, { z: 70, borderColor: 'rgba(200, 110, 30, 1)', duration: 0.8, ease: EASE.move }, t + 0.3)
    enter(tl, q('.label'), t + 0.9, { y: 0, x: -8, duration: 0.3, stagger: 0.2 })
  })
  step((t) => {
    enter(tl, q('.aim'), t, { y: 0, duration: 0.3 })
    tl.fromTo(q('.press'), { autoAlpha: 0, z: 330 }, { autoAlpha: 1, z: 74, duration: 0.6, ease: 'power2.in' }, t)
    tl.fromTo(q('.ring'), { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.35 }, t + 0.6)
  })
})
</script>

<template>
  <div ref="root" class="layers">
    <div class="space">
      <div class="scene">
        <TeaShop bare />
        <div class="aim" />
        <div class="sheet" />
        <div class="press"><div class="ring" /></div>
      </div>
    </div>
    <div class="labels">
      <p class="label"><span class="swatch red" />Your press</p>
      <p class="label"><span class="swatch orange" />The glow, on top</p>
      <p class="label"><span class="swatch yellow" />The Pay button, underneath it</p>
    </div>
  </div>
</template>

<style scoped>
.layers { display: grid; grid-template-columns: 1fr 380px; align-items: center; gap: 30px; height: 520px; font-size: 22px; }
.space { display: grid; place-items: center; }
.scene { position: relative; transform-style: preserve-3d; }
.sheet { position: absolute; inset: auto 0 0; box-sizing: border-box; height: 220px; border: 2px solid; border-radius: 0 0 26px 26px; background: linear-gradient(#f2994a1f, #f2994a99); }
.aim { position: absolute; left: 62px; bottom: 50px; box-sizing: border-box; width: 36px; height: 36px; border: 3px dashed #b8322a; border-radius: 50%; }
.press { position: absolute; left: 62px; bottom: 50px; width: 36px; height: 36px; border-radius: 50%; background: #b8322a; }
.ring { position: absolute; inset: -18px; border: 4px solid #b8322a; border-radius: 50%; }
.label { display: flex; align-items: center; gap: 14px; margin: 18px 0; }
.swatch { flex: none; width: 24px; height: 24px; border-radius: 6px; }
.red { background: #b8322a; border-radius: 50%; }
.orange { background: #f2994a; }
.yellow { background: var(--c-sunflower); }
</style>

<style>
.vis-stage.vis-narrow .layers { grid-template-columns: 1fr; height: 600px; gap: 0; align-content: center; }
.vis-stage.vis-narrow .layers .labels { padding: 0 12px; }
.vis-stage.vis-narrow .layers .label { margin: 10px 0; }
</style>
