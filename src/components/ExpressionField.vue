<script setup lang="ts">
import { evaluate } from "../common/expression";
import type { Rounding } from "../common/expression";
import ThousandsField from "./ThousandsField.vue";

/**
 * 四則演算の式の入力欄。整数は 3 桁ごとに「,」で区切って出し、計算できない式の間はエラーの色にする。
 * rounding は、割り算の端数の直し方
 */
defineProps<{ label: string; rounding: Rounding }>();
const value = defineModel<string>({ required: true });
</script>

<template>
  <ThousandsField
    v-model="value"
    :label
    :aria-invalid="evaluate(value, rounding) === undefined"
  />
</template>

<style scoped>
input {
  text-align: right;
}
</style>
