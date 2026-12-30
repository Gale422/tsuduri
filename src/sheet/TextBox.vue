<script setup lang="ts">
import { ref } from "vue";
import SectionBox from "../components/SectionBox.vue";

/** 複数行の文字を書くセクション。文字があれば初めに開いておき、なければ折りたたむ。default は入力欄の下に置く */
defineProps<{ id: string; title: string; placeholder?: string }>();
const text = defineModel<string>({ required: true });

const isOpen = ref(text.value !== "");
</script>

<template>
  <SectionBox :id v-model:open="isOpen" :title>
    <textarea v-model="text" :aria-label="title" :placeholder></textarea>
    <slot></slot>
  </SectionBox>
</template>

<style scoped>
textarea {
  min-height: 20dvh;
}
</style>
