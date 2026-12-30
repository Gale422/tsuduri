<script setup lang="ts">
import { useId } from "vue";

/** 押すと、title の見出しの付いた小さな窓をそばに開くボタン。label はボタンの文字。窓を開く直前に open を送る */
defineProps<{ label: string; title: string }>();
const emit = defineEmits<{ open: [] }>();

const windowId = useId();

const sendOpen = ({ newState }: ToggleEvent) => {
  if (newState === "open") emit("open");
};
</script>

<template>
  <div class="popup-scope">
    <button type="button" class="plain popup-anchor" :popovertarget="windowId">{{ label }}</button>
    <div :id="windowId" popover class="popup" @beforetoggle="sendOpen($event as ToggleEvent)">
      <h2>{{ title }}</h2>
      <slot></slot>
    </div>
  </div>
</template>

<style scoped>
.popup {
  max-height: 80dvh;
  padding: var(--space);
}

h2 {
  margin: 0 0 var(--gap);
  color: var(--main-text);
  font: bold 1rem/1.4 var(--serif);
}
</style>
