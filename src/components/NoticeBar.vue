<script setup lang="ts">
import { ref } from "vue";

/** CSS の position を指定したいちばん近い祖先の下の端に、notify で渡したお知らせを数秒間出す */
const notice = ref("");
let timer = 0;

/** お知らせを出す。前のお知らせが出ていれば替える */
function notify(text: string) {
  notice.value = text;
  clearTimeout(timer);
  timer = window.setTimeout(() => (notice.value = ""), 4000);
}
defineExpose({ notify });
</script>

<template>
  <p v-show="notice" class="notice" role="status">{{ notice }}</p>
</template>

<style scoped>
.notice {
  position: absolute;
  inset: auto 0 var(--space);
  width: fit-content;
  max-width: 90vw;
  margin: 0 auto;
  padding: 0.7em 1.4em;
  border-radius: var(--radius);
  background: var(--ink);
  color: var(--sheet);
}
</style>
