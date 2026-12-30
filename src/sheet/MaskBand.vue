<script setup lang="ts">
import { randomInteger } from "../common/random";
import type { Range } from "./mask";

/** 文字の代わりに出す帯。長さは length の範囲の文字数からでたらめに決めて、入らない所では縮める */
const { length } = defineProps<{ length: Range }>();

const gridTemplateColumns = `minmax(0, ${randomInteger(...length)}em)`;
</script>

<template>
  <span class="band" :style="{ gridTemplateColumns }"></span>
</template>

<style scoped>
.band {
  display: inline-grid;
  height: 0.8em;
  border-radius: var(--radius);
  background: var(--field-line);
  vertical-align: middle;
}
</style>
