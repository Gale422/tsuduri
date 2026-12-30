<script setup lang="ts">
import { computed } from "vue";
import SheetValue from "./SheetValue.vue";
import type { SheetTable } from "./table";

/** シートの値の表。行がなければ「なし」と出す。値はどれも、欄の名前のない値として出す */
const { rows } = defineProps<SheetTable>();

const hasNames = computed(() => rows.some(({ name }) => name !== undefined));
</script>

<template>
  <span v-if="rows.length === 0">なし</span>
  <table v-else class="sheet-table">
    <thead>
      <tr>
        <th v-if="hasNames"></th>
        <th v-for="column in columns" :key="column" class="caption">{{ column }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="({ name, values }, index) in rows" :key="index">
        <th v-if="hasNames">{{ name }}</th>
        <td v-for="(text, column) in values" :key="column"><SheetValue :text /></td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
:is(th, td) {
  text-align: left;
}

/* 長い文の列があっても、短い文の列を 1 文字ずつ折り返さない */
td {
  min-width: 5em;
}

/* 1% は、中の文字に合わせて縮めるための値 */
tbody th {
  width: 1%;
  color: var(--ink-soft);
  white-space: nowrap;
}
</style>
