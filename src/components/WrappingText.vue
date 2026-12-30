<script setup lang="ts">
/** 改行を入力できないテキスト欄。長い文は折り返して全体を表示する */
defineProps<{ label: string }>();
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
    rows="1"
    :aria-label="label"
    @input="take"
    @keydown.enter.prevent
  ></textarea>
</template>

<style scoped>
textarea {
  min-height: var(--control);
  padding-block: 0.1em;
  overflow: hidden;
  resize: none;
}
</style>
