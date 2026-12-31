<script setup lang="ts">
/** 改行を入力できないテキスト欄。長い文は折り返して全体を表示する。短い文でも rows 行分の高さを残す */
const { rows = 1 } = defineProps<{ label: string; rows?: number }>();
const value = defineModel<string>({ required: true });

function take(event: Event) {
  const field = event.target as HTMLTextAreaElement;
  const text = field.value.replace(/[\r\n]+/g, "");
  if (field.value !== text) field.value = text;
  value.value = text;
}
</script>

<template>
  <textarea
    :value
    :rows
    :aria-label="label"
    :style="{ '--rows': rows }"
    @input="take"
    @keydown.enter.prevent
  ></textarea>
</template>

<style scoped>
textarea {
  min-height: calc(var(--control) + (var(--rows) - 1) * 1lh);
  padding-block: 0.1em;
  overflow: hidden;
  resize: none;
}
</style>
