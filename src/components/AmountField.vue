<script setup lang="ts">
import { computed } from "vue";
import type { NumberFieldValue } from "../common/number-field-value";
import { halfWidth } from "../common/text";
import ThousandsField from "./ThousandsField.vue";

/** 3 桁ごとに「,」で区切って出す整数の入力欄。整数でない文字は未入力とみなす */
defineProps<{ label: string }>();
const value = defineModel<NumberFieldValue>({ required: true });

const text = computed({
  get: () => String(value.value),
  set(written) {
    const number = Number(halfWidth(written, /[０-９－]/g));
    value.value = written.trim() !== "" && Number.isInteger(number) ? number : "";
  },
});
</script>

<template>
  <ThousandsField v-model="text" :label inputmode="numeric" />
</template>

<style scoped>
input {
  min-width: 2.6em;
  padding: 0 0.1em;
  text-align: center;
}
</style>
