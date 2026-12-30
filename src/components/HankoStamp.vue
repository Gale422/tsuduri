<script setup lang="ts">
import { computed } from "vue";

/** 朱色の二重の枠の四角に text を 1 行で入れた、ハンコの画像。text は全角の文字。大きさは周りの文字の大きさで決まる */
const { text } = defineProps<{ text: string }>();

/** 1 文字の幅を 20 とした、画像の幅 */
const width = computed(() => [...text].length * 20 + 24);
</script>

<template>
  <svg role="img" :aria-label="text" :viewBox="`0 0 ${width} 36`">
    <rect x="1.5" y="1.5" :width="width - 3" height="33" rx="3" stroke-width="3" />
    <rect x="6" y="6" :width="width - 12" height="24" rx="1" stroke-width="1" />
    <text :x="width / 2" y="18.5" :textLength="width - 28">{{ text }}</text>
  </svg>
</template>

<style scoped>
svg {
  height: 2em;
  fill: none;
  stroke: currentcolor;
  color: light-dark(#cf3a1f, #ff7f63);
}

text {
  fill: currentcolor;
  stroke: none;
  font: bold 18px var(--serif);
  text-anchor: middle;
  dominant-baseline: central;
}
</style>
