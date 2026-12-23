<script setup lang="ts">
import { ref } from 'vue'
import TeaShop from '../shop/TeaShop.vue'
import { useClickTimeline } from '../visuals'

/** The shop for the reader to press: with the glow over its button, or with the fix. */
defineProps<{ fixed?: boolean }>()
const root = ref<HTMLElement | null>(null)
useClickTimeline(root, () => {})
</script>

<template>
  <div ref="root" class="counter">
    <TeaShop live :glow="fixed ? 'lets-through' : 'covers'" />
  </div>
</template>

<style scoped>
.counter { display: grid; justify-items: center; padding: 10px 0; }
</style>
