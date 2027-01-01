<script setup lang="ts">
import type { Line, Pull } from './pulls'

/** A pull request: its title and the lines it changes. With `pick`, each line is a button. */
defineProps<{ pull: Pull, by: string, pick?: boolean, covered?: boolean, open?: string[] }>()
defineEmits<{ pick: [line: Line] }>()
</script>

<template>
  <div class="pc">
    <div class="pc-head"><p class="pc-title">{{ pull.title }}</p><p class="pc-by">{{ by }}</p></div>
    <slot />
    <div v-for="file in pull.files" :key="file.name" class="pc-file">
      <p class="pc-name">{{ file.name }}</p>
      <template v-for="line in file.lines" :key="line.code">
        <component :is="pick ? 'button' : 'div'" class="pc-line" :class="{ old: line.old, covered, pick }"
          :type="pick ? 'button' : undefined" :aria-hidden="covered || undefined" @click="pick && $emit('pick', line)">
          <code>{{ line.old ? ' ' : '+' }} {{ line.code }}</code>
        </component>
        <p v-if="open?.includes(line.code)" class="pc-note">{{ line.wrong }}</p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.pc { overflow: hidden; border: 1.5px solid var(--c-border); border-radius: 20px; background: #fff; font-size: 21px; color: var(--c-indigo); }
.pc p { margin: 0; }
.pc-head { padding: 20px 26px 18px; }
.pc-title { font: 800 28px/1.2 var(--f-display); }
.pc .pc-by { margin-top: 4px; font-size: 19px; color: var(--c-slate); }
.pc-file { border-top: 1.5px solid var(--c-border); padding-bottom: 10px; }
.pc-name { padding: 10px 26px; font-size: 18px; color: var(--c-slate); }
.pc-line { display: flex; align-items: center; width: 100%; box-sizing: border-box; margin: 0; padding: 6px 26px; border: 0; border-radius: 0; background: #e9f3ea; color: inherit; text-align: left; }
.pc-line code { padding: 0; background: none; color: inherit; font: 20px/1.5 var(--f-mono); white-space: pre; }
.pc-line.old { background: transparent; color: var(--c-slate); }
.pc-line.pick { height: 68px; border-bottom: 1.5px solid #fff; cursor: pointer; }
.pc-line.pick:hover { box-shadow: inset 6px 0 0 var(--c-sunflower); }
.pc-line.pick:focus-visible { outline: 3px solid var(--c-indigo); outline-offset: -4px; }
.pc-line.covered { height: 68px; border-bottom: 1.5px solid #fff; }
.pc-line.covered code { border-radius: 8px; background: currentcolor; opacity: 0.16; user-select: none; }
.pc .pc-note { margin: 8px 26px 14px; padding: 10px 18px; border-radius: 14px; background: var(--c-sunflower); color: var(--c-on-accent); font-weight: 600; }
</style>

<style>
.vis-stage.vis-narrow .pc-head, .vis-stage.vis-narrow .pc-name { padding-left: 16px; padding-right: 16px; }
.vis-stage.vis-narrow .pc-line { padding: 5px 12px; }
.vis-stage.vis-narrow .pc-line.pick, .vis-stage.vis-narrow .pc-line.covered { height: 76px; }
.vis-stage.vis-narrow .pc-line code { font-size: 16.5px; }
.vis-stage.vis-narrow .pc .pc-note { margin: 8px 12px 12px; }
</style>
