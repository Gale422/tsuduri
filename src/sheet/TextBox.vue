<script setup lang="ts">
import { nextTick, ref } from "vue";
import { samePlace } from "../common/text";
import SectionBox from "../components/SectionBox.vue";

/**
 * 複数行の文字を書くセクション。文字があれば初めに開いておき、なければ折りたたむ。default は入力欄の下に置く。
 * tidy は、書き換えて欄を離れた時に、書いた文字を直す処理。「,」のほかの文字の数と順は変えないこと
 */
const { tidy = (written) => written } = defineProps<{
  id: string;
  title: string;
  placeholder?: string;
  tidy?: (written: string) => string;
}>();
const text = defineModel<string>({ required: true });

const isOpen = ref(text.value !== "");

/** 書いた文字を直す。欄に書き続けられる時は、書く位置を同じ文字の後ろに戻す */
async function finish(event: Event) {
  const area = event.target as HTMLTextAreaElement;
  // 日本語入力の途中では text に入っていない文字もあるので、欄から読む
  const { value, selectionStart } = area;
  const tidied = tidy(value);
  if (tidied === value) return;
  text.value = tidied;
  await nextTick();
  if (document.activeElement !== area) return;
  const caret = samePlace(value, selectionStart, tidied);
  area.setSelectionRange(caret, caret);
}
</script>

<template>
  <SectionBox :id v-model:open="isOpen" :title>
    <textarea v-model="text" :aria-label="title" :placeholder @change="finish"></textarea>
    <slot></slot>
  </SectionBox>
</template>

<style scoped>
textarea {
  min-height: 20dvh;
}
</style>
