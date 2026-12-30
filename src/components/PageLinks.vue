<script setup lang="ts">
import { computed } from "vue";

/** ページを移るリンク。最初と最後と、今のページの前後 4 ページを出す。1 ページだけなら何も出さない */
const { page, last, urlOf } = defineProps<{
  page: number;
  last: number;
  urlOf: (page: number) => string;
}>();

const pages = computed(() =>
  Array.from({ length: last }, (_, index) => index + 1).filter(
    (each) => each === 1 || each === last || Math.abs(each - page) <= 4,
  ),
);
</script>

<template>
  <nav v-if="last > 1" aria-label="ページ">
    <template v-for="(each, index) in pages" :key="each">
      <span v-if="index > 0 && each - pages[index - 1]! > 1">...</span>
      <b v-if="each === page" class="plain" aria-current="page">{{ each }}</b>
      <a v-else class="plain" :href="urlOf(each)">{{ each }}</a>
    </template>
  </nav>
</template>

<style scoped>
nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

b {
  cursor: default;
}
</style>
