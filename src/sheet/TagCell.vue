<script setup lang="ts">
import { tagSearch } from "./tags";

/** 一覧の行の、タグのマス。タグを押すと、そのタグのシートの一覧を開く */
defineProps<{ tags?: readonly string[] }>();
</script>

<template>
  <td class="tags">
    <a v-for="tag in tags" :key="tag" :href="tagSearch(tag)">{{ tag }}</a>
  </td>
</template>

<style scoped>
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.6em;
}

/* 行の全体に広げたリンクより、タグのリンクを手前にする */
a {
  position: relative;
  color: var(--main-text);
}
</style>
