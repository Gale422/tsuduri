<script setup lang="ts">
import SuggestedText from "../components/SuggestedText.vue";
import { titleTypes } from "./terms";
import type { TitleType } from "./terms";

/** 称号の入力欄の行。項目名は label。duplicated の間はタイプの欄をエラーの色にする */
defineProps<{ label: string; suggestions: readonly string[]; duplicated: boolean }>();
const name = defineModel<string>("name", { required: true });
const type = defineModel<TitleType | "">("type", { required: true });
</script>

<template>
  <div class="grid-row">
    <span class="caption">{{ label }}</span>
    <SuggestedText v-model="name" :label :suggestions />
    <select v-model="type" :aria-label="`${label}のタイプ`" :aria-invalid="duplicated">
      <option value=""></option>
      <option v-for="choice in titleTypes" :key="choice" :value="choice">{{ choice }}</option>
    </select>
    <slot></slot>
  </div>
</template>

<style scoped>
.grid-row {
  align-items: center;
}

select {
  width: 4em;
}
</style>
