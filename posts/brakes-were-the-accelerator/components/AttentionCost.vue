<script setup lang="ts">
import { ref } from 'vue'
import { enter, pop, useClickTimeline } from '../visuals'

/**
 * Bonnet's three reasons watching agents is tiring, one panel per click:
 * reviewing code we didn't write (question marks appear), switching (agents finishing cut our
 * focus into ever shorter blocks), near misses (a slot machine that lands one reel short).
 */
const lines = [86, 62, 92, 48, 74, 58]
const unclear = [1, 3, 4]
const focus = [70, 40, 20, 10]
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, ({ tl, step, q }) => {
  step(t => {
    enter(tl, q('.p-review'), t, { x: -18, y: 0 })
    pop(tl, q('.q'), t + 0.35, { stagger: 0.15 })
  })
  step(t => {
    enter(tl, q('.p-switch'), t, { x: -18, y: 0 })
    enter(tl, q('.seg'), t + 0.25, { x: -8, y: 0, stagger: 0.12, duration: 0.3 })
    pop(tl, q('.ping'), t + 0.3, { stagger: 0.12 })
  })
  step(t => {
    enter(tl, q('.p-slot'), t, { x: -18, y: 0 })
    enter(tl, q('.reel'), t + 0.3, { y: -26, stagger: 0.25, duration: 0.35 })
    pop(tl, q('.miss'), t + 1.1)
  })
})
</script>

<template>
  <div ref="root" class="cost">
    <div class="panel p-review">
      <div class="pic code">
        <div v-for="(w, i) in lines" :key="i" class="line">
          <span class="bar" :style="{ width: `${w}%` }" />
          <span v-if="unclear.includes(i)" class="q">?</span>
        </div>
      </div>
      <div class="name">Reviewing</div>
      <div class="sub">code we didn't write</div>
    </div>

    <div class="panel p-switch">
      <div class="pic focus">
        <div class="track">
          <template v-for="(w, i) in focus" :key="i">
            <span class="seg" :style="{ width: `${w}px` }" />
            <span v-if="i < focus.length - 1" class="ping">!</span>
          </template>
        </div>
        <div class="axis">focus, cut shorter each time</div>
      </div>
      <div class="name">Switching</div>
      <div class="sub">each agent that finishes</div>
    </div>

    <div class="panel p-slot dark">
      <div class="pic slot">
        <div class="machine">
          <span class="reel ok">✓</span>
          <span class="reel ok">✓</span>
          <span class="reel bad">✗</span>
        </div>
        <span class="lever"><i /></span>
        <div class="miss">So close. One more prompt?</div>
      </div>
      <div class="name">Near misses</div>
      <div class="sub">90% right keeps us pulling</div>
    </div>
  </div>
</template>

<style scoped>
.cost { display: flex; gap: 20px; }
.panel { width: 262px; padding: 22px 22px 20px; border-radius: 22px; background: var(--c-track); }
.panel.dark { background: var(--c-indigo); color: var(--c-canvas); }
.pic { height: 168px; margin-bottom: 16px; position: relative; }
.name { font-family: var(--f-display); font-weight: 800; font-size: 26px; }
.sub { font-size: 19px; color: var(--c-slate); line-height: 1.25; }
.dark .sub { color: var(--c-haze); }

/* Reviewing: someone else's code, with the lines we can't explain */
.code { display: flex; flex-direction: column; gap: 13px; padding-top: 8px; }
.line { display: flex; align-items: center; gap: 10px; height: 14px; }
.bar { height: 12px; border-radius: 6px; background: var(--c-slate); opacity: 0.55; }
.q { flex: none; width: 26px; height: 26px; border-radius: 50%; background: var(--c-sunflower); color: var(--c-indigo);
  font-family: var(--f-display); font-weight: 800; font-size: 18px; display: grid; place-items: center; }

/* Switching: focus blocks that get shorter with every interruption */
.focus { display: flex; flex-direction: column; justify-content: center; gap: 14px; }
.track { display: flex; align-items: center; gap: 4px; }
.seg { height: 40px; border-radius: 8px; background: var(--c-indigo); flex: none; }
.ping { flex: none; width: 20px; height: 20px; border-radius: 50%; background: var(--c-sunflower); color: var(--c-indigo);
  font-family: var(--f-display); font-weight: 800; font-size: 16px; display: grid; place-items: center; }
.axis { font-size: 16px; color: var(--c-slate); }

/* Near misses: the slot machine */
.slot { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; padding-top: 10px; }
.machine { display: flex; gap: 8px; padding: 10px; border-radius: 16px; background: var(--c-canvas); }
.reel { width: 52px; height: 64px; border-radius: 10px; background: #fff; display: grid; place-items: center;
  font-family: var(--f-display); font-weight: 800; font-size: 36px; color: var(--c-indigo); border: 2px solid var(--c-border); }
.reel.bad { color: #C2410C; }
.lever { position: absolute; left: 202px; top: 26px; width: 6px; height: 56px; border-radius: 3px; background: var(--c-haze); }
.lever i { position: absolute; left: -7px; top: -12px; width: 20px; height: 20px; border-radius: 50%; background: var(--c-sunflower); }
.miss { font-size: 19px; font-weight: 600; color: var(--c-sunflower); }
</style>
