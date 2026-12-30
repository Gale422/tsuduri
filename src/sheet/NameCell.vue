<script setup lang="ts">
import type { ShownRow } from "./list-search";

/** 一覧の行の、名前のマス。行に CSS の position の指定があれば、行のどこを押しても url を開く */
defineProps<{ row: ShownRow; url: string }>();
</script>

<template>
  <td>
    <a class="sheet" :href="url">
      <small v-if="row.epithet">“{{ row.epithet }}”</small>
      {{ row.name ?? "非公開データ" }}
    </a>
    <small v-if="row.unlisted" class="unlisted">一覧に非表示</small>
  </td>
</template>

<style scoped>
.sheet {
  color: var(--main-text);
  font-weight: bold;
  text-decoration: none;

  /* 行のどこを押しても開けるように、リンクの範囲を行の全体に広げる */
  &::after {
    position: absolute;
    inset: 0;
    content: "";
  }
}

.unlisted {
  display: inline-block;
  margin-inline-start: 0.5em;
  padding: 0 0.5em;
  border: 1px solid var(--field-line);
  border-radius: var(--radius);
  color: var(--ink-soft);
}
</style>
