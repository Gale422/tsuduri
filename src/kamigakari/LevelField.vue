<script setup lang="ts">
/** 世界干渉LV の入力欄。書き終えた数を request に渡してから、level を出し直す */
const { level, request } = defineProps<{
  level: number;
  label: string;
  request: (level: number) => void;
}>();

function take(event: Event) {
  const field = event.target as HTMLInputElement;
  request(field.valueAsNumber);
  field.value = String(level);
}
</script>

<template>
  <input type="number" :value="level" :aria-label="label" @change="take" />
</template>

<style scoped>
input {
  text-align: center;
  appearance: textfield;
}

input::-webkit-inner-spin-button {
  display: none;
}
</style>
