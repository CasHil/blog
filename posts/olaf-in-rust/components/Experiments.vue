<script setup lang="ts">
const rows = [
  { change: 'Skip work nobody needs', same: true, time: '0.79×', kept: true, why: 'kept' },
  { change: 'Multiply and add in one step', same: false, time: 'not timed', kept: false, why: 'dropped' },
  { change: 'Reorder code by what runs most', same: true, time: '0.98×', kept: false, why: 'dropped: too little' },
  { change: 'Build for newer CPUs only', same: true, time: '0.93×', kept: false, why: 'dropped: fails on old' },
  { change: 'Two loops, for old and new CPUs', same: true, time: '0.92×', kept: true, why: 'kept' },
]
</script>

<template>
  <div class="experiments">
    <div class="row head"><span>One change</span><span>Same bytes?</span><span>Time</span><span>Verdict</span></div>
    <div v-for="(r, i) in rows" :key="i" class="row">
      <span class="change">{{ r.change }}</span>
      <span class="same" :class="{ bad: !r.same }">{{ r.same ? '✓ same' : '✕ differ' }}</span>
      <span class="time">{{ r.time }}<span v-if="r.same" class="unit"> the time</span></span>
      <span class="why" :class="{ kept: r.kept }">{{ r.why }}</span>
    </div>
  </div>
</template>

<style scoped>
.experiments { padding: 4px 0 10px; font-size: 19px; color: var(--c-indigo); }
.row { display: grid; grid-template-columns: 1fr 130px 110px 250px; align-items: center; gap: 16px; min-height: 54px; border-bottom: 1px solid var(--c-border); }
.row:last-child { border-bottom: 0; }
.head { min-height: 38px; font-size: 17px; color: var(--c-slate); }
.change { font-weight: 700; }
.same.bad { color: #b8322a; font-weight: 700; }
.time { font-variant-numeric: tabular-nums; }
.unit { display: none; }
.why { justify-self: start; color: var(--c-slate); }
.why.kept { padding: 6px 18px; border-radius: var(--r-pill); background: var(--c-sunflower); color: var(--c-on-accent); font-weight: 700; }
</style>

<style>
.vis-stage.vis-narrow .experiments .head { display: none; }
.vis-stage.vis-narrow .experiments .row { grid-template-columns: 74px 122px 1fr; gap: 4px 12px; padding: 12px 0; font-size: 17px; }
.vis-stage.vis-narrow .experiments .change { grid-column: 1 / -1; font-size: 18px; }
.vis-stage.vis-narrow .experiments .why { justify-self: end; }
.vis-stage.vis-narrow .experiments .unit { display: inline; }
</style>
