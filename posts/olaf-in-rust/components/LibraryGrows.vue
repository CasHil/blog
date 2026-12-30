<script setup lang="ts">
const props = withDefaults(defineProps<{ after?: boolean }>(), { after: false })
const sizes = ['10 min', '1 h', '4 h', '12 h', '24 h']
const measures = [
  { name: 'Clips recognised', unit: '%', digits: 1, low: 45, high: 100, limit: 0, own: [91.7, 90.6, 83.3, 72.5, 57.5], climbed: [92.2, 92.2, 92.2, 92.2, 90.0], ownBelow: true },
  { name: 'Memory', unit: ' KiB', digits: 0, low: 0, high: 1000, limit: 192, own: [134, 365, 452, 733, 881], climbed: [59, 65, 87, 152, 237], ownBelow: false },
]
type Measure = typeof measures[number]
const LEFT = 30, STEP = 92, TOP = 40, TALL = 180, FLOOR = TOP + TALL
const x = (i: number) => LEFT + i * STEP
const y = (m: Measure, value: number) => FLOOR - (value - m.low) / (m.high - m.low) * TALL
const path = (m: Measure, values: number[]) => values.map((v, i) => `${x(i)},${y(m, v)}`).join(' ')
const LABELLED = [0, 3, 4]
const spot = (m: Measure, i: number) => {
  if (m.ownBelow) return i === 4 ? { dx: 0, dy: 26 } : { dx: i ? 24 : 6, dy: -14 }
  return i ? { dx: i === 4 ? 0 : -24, dy: -14 } : { dx: 46, dy: 9 }
}
</script>

<template>
  <div class="grows">
    <svg v-for="m in measures" :key="m.name" viewBox="0 0 440 262" role="img" :aria-label="`${m.name}, for a library of ${sizes.join(', ')}: ${m.own.join(', ')}${m.unit} with Olaf’s own settings${props.after ? `, ${m.climbed.join(', ')}${m.unit} with the new settings` : ''}`">
      <text class="title" x="0" y="17">{{ m.name }}</text>
      <template v-if="m.limit">
        <rect class="fits" :x="LEFT - 14" :y="y(m, m.limit)" :width="4 * STEP + 28" :height="FLOOR - y(m, m.limit)" />
        <text class="limit" :x="x(4) + 14" :y="FLOOR - 7">fits: {{ m.limit }} KiB</text>
      </template>
      <polyline class="line own" :class="{ past: props.after }" :points="path(m, m.own)" />
      <circle v-for="(v, i) in m.own" :key="i" class="own" :class="{ past: props.after }" :cx="x(i)" :cy="y(m, v)" r="5" />
      <template v-if="!props.after">
        <text v-for="i in LABELLED" :key="i" class="value" :x="x(i) + spot(m, i).dx" :y="y(m, m.own[i]) + spot(m, i).dy">{{ m.own[i].toFixed(m.digits) }}{{ m.unit }}</text>
      </template>
      <template v-else>
        <polyline class="line climbed" :points="path(m, m.climbed)" />
        <circle v-for="(v, i) in m.climbed" :key="i" class="climbed" :cx="x(i)" :cy="y(m, v)" r="6" />
        <text class="value" :x="x(4)" :y="y(m, m.climbed[4]) - 14">{{ m.climbed[4].toFixed(m.digits) }}{{ m.unit }}</text>
        <text class="value old" :x="x(4)" :y="y(m, m.own[4]) + (m.ownBelow ? 26 : -14)">{{ m.own[4].toFixed(m.digits) }}{{ m.unit }}</text>
      </template>
      <line class="axis" :x1="LEFT - 14" :x2="x(4) + 14" :y1="FLOOR" :y2="FLOOR" />
      <text v-for="(size, i) in sizes" :key="size" class="size" :x="x(i)" :y="FLOOR + 24">{{ size }}</text>
    </svg>
    <p v-if="props.after" class="key"><span class="now">The new settings</span><span class="was">Olaf’s own settings</span></p>
  </div>
</template>

<style scoped>
.grows { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 60px; padding-bottom: 6px; }
svg { display: block; width: 100%; height: auto; overflow: visible; }
text { fill: var(--c-indigo); font: 400 16px var(--f-sans); }
.title { font-weight: 700; font-size: 19px; }
.value { font-weight: 700; text-anchor: middle; font-size: 17px; }
.value.old, .size, .limit { fill: var(--c-slate); }
.size { text-anchor: middle; }
.limit { text-anchor: end; }
.fits { fill: #e4e2dd; }
.line { fill: none; stroke-width: 3.5; stroke-linejoin: round; }
.line.own { stroke: var(--c-indigo); }
.line.past { stroke: #a9a7c4; }
.line.climbed { stroke: var(--c-sunflower); stroke-width: 5; }
circle.own { fill: var(--c-indigo); }
circle.past { fill: #a9a7c4; }
circle.climbed { fill: var(--c-sunflower); }
.axis { stroke: var(--c-border); stroke-width: 1.5; }
.key { grid-column: 1 / -1; display: flex; gap: 32px; margin: 0; font-size: 18px; color: var(--c-indigo); }
.key span::before { content: ''; display: inline-block; width: 26px; height: 5px; margin-right: 10px; vertical-align: middle; background: var(--c-sunflower); }
.key .was::before { background: #a9a7c4; }
</style>

<style>
.vis-stage.vis-narrow .grows { grid-template-columns: 1fr; }
</style>
