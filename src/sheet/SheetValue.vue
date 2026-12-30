<script setup lang="ts">
import { inject } from "vue";
import MarkupView from "../components/MarkupView";
import { formattedLine } from "./formatting";
import "./formatting.css";
import { disclosureKey } from "./mask";
import type { Range } from "./mask";
import MaskBand from "./MaskBand.vue";

/**
 * シートの値 1 つ。text があれば書式を変換して出し、なければ default を出す。
 * 見せない値なら、代わりに値によらない長さの帯を出す。
 * field は見せるかを決める欄の名前。length は帯の長さで、なければ text に 2 文字から 14 文字、default に 1 文字
 */
const { field, text, length } = defineProps<{ field?: string; text?: string; length?: Range }>();

const isDisclosed = inject(disclosureKey)!;
</script>

<template>
  <span v-if="isDisclosed(field)" class="formatted">
    <slot><MarkupView :nodes="formattedLine(text ?? '')" /></slot>
  </span>
  <span v-else role="img" aria-label="非公開">
    <MaskBand :length="length ?? (text === undefined ? [1, 1] : [2, 14])" />
  </span>
</template>

<style scoped>
span {
  overflow-wrap: anywhere;
}
</style>
