<script setup lang="ts">
/** 画面の終わりに、文と、ページの先頭へのリンクを出す */
defineProps<{ text: string }>();
</script>

<template>
  <footer>
    <p>{{ text }}</p>
    <a href="#">ページの先頭へ</a>
  </footer>
</template>

<style scoped>
footer {
  padding: 2dvh 2vw;
  color: var(--ink-soft);
  font-size: 0.75rem;
  text-align: center;
}

p {
  margin: 0;
}

a {
  color: inherit;
}
</style>
