<script setup lang="ts">
import { frameRatio } from "./image-frame";

/** 縦長の枠に、画像を枠いっぱいに出す。枠からはみ出す所は切る。url が空の文字列なら空の枠を出す */
defineProps<{ url: string; alt: string }>();
</script>

<template>
  <span class="image-frame" :style="{ aspectRatio: frameRatio }">
    <img v-if="url" :src="url" :alt />
  </span>
</template>

<style scoped>
.image-frame {
  display: block;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 1.5);
  background: var(--tint);
}

img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
