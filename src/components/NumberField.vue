<script setup lang="ts">
import type { NumberFieldValue } from "../common/number-field-value";

/** 整数の入力欄。locked の間は書き換えられない。数として読めない文字は、欄を離れると消す */
defineProps<{ label: string; locked?: boolean }>();
const value = defineModel<NumberFieldValue>({ required: true });

function clearUnreadable({ target }: FocusEvent) {
  const input = target as HTMLInputElement;
  // 数として読めない文字がある間も、value は空の文字列
  if (input.value === "") input.value = "";
}
</script>

<template>
  <input
    v-model.number="value"
    type="number"
    step="1"
    :aria-label="label"
    :readonly="locked"
    @blur="clearUnreadable"
  />
</template>

<style scoped>
input {
  min-width: 2.6em;
  padding: 0 0.1em;
  text-align: center;
  appearance: textfield;
}

input::-webkit-inner-spin-button {
  display: none;
}
</style>
