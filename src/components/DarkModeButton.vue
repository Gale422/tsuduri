<script setup lang="ts">
import { computed } from "vue";
import { dark } from "./dark-mode";

/** ページのダークモードを切り替えるボタン。押した後の見た目を、アイコンと名前で表す */
const next = computed(() =>
  dark.value
    ? {
        label: "ライトモード",
        path: "M8 5.2a2.8 2.8 0 1 0 0 5.6a2.8 2.8 0 1 0 0-5.6M8 1.2v1.4M8 13.4v1.4M1.2 8h1.4M13.4 8h1.4M3.2 3.2l1 1M11.8 11.8l1 1M3.2 12.8l1-1M11.8 4.2l1-1",
      }
    : { label: "ダークモード", path: "M13.2 9.6a5.6 5.6 0 1 1-6.8-6.8a4.6 4.6 0 0 0 6.8 6.8z" },
);
</script>

<template>
  <button type="button" class="plain" :aria-label="next.label" :title="next.label" @click="dark = !dark">
    <svg viewBox="0 0 16 16" aria-hidden="true"><path :d="next.path" /></svg>
  </button>
</template>

<style scoped>
.plain {
  padding: 0 0.45em;
}

svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.5;
}
</style>
