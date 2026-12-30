<script setup lang="ts">
import { ref } from "vue";

/**
 * 欄を縦に並べて、終わりに button の文字の送るボタンを出す。
 * action が済むまではボタンを押せなくして、action が投げた例外の文をボタンの上に出す
 */
const { action } = defineProps<{ button: string; action: () => Promise<void> }>();

const busy = ref(false);
const problem = ref("");

async function submit() {
  if (busy.value) return;
  busy.value = true;
  problem.value = "";
  try {
    await action();
  } catch (error) {
    problem.value = (error as Error).message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <form @submit.prevent="submit">
    <slot></slot>
    <p v-if="problem" class="problem" role="alert">{{ problem }}</p>
    <button type="submit" class="plain" :disabled="busy">{{ button }}</button>
  </form>
</template>

<style scoped>
form {
  display: flex;
  flex-direction: column;
  gap: var(--space);
  align-items: stretch;
}

.problem {
  margin: 0;
  color: var(--error);
}

button {
  align-self: start;
  padding: 0 1.5em;

  &:disabled {
    cursor: progress;
  }
}
</style>
