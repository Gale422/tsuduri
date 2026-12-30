<script setup lang="ts" generic="Name extends string">
import type { CalculationColumn } from "./calculation";
import SheetValue from "./SheetValue.vue";

/**
 * names の項目ごとに、値を左から順に計算する表。
 * groups は、列を左から span 列ずつまとめる見出し。
 * head は項目名の代わりに出す行の見出し、cell は値の代わりに出すマスの中身。item はその行の項目
 */
defineProps<{
  names: readonly Name[];
  columns: readonly CalculationColumn<Name>[];
  groups?: readonly { title: string; span: number }[];
}>();
defineSlots<{
  head?(row: { item: Name }): unknown;
  cell?(cell: { item: Name; column: CalculationColumn<Name> }): unknown;
}>();
</script>

<template>
  <table class="sheet-table">
    <thead>
      <tr v-if="groups">
        <th></th>
        <th v-for="{ title, span } in groups" :key="title" :colspan="span" class="group">
          {{ title }}
        </th>
      </tr>
      <tr>
        <th></th>
        <th v-for="({ title, kind }, index) in columns" :key="index" :class="['caption', kind]">
          {{ title }}
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="name in names" :key="name">
        <th class="name">
          <slot name="head" :item="name">{{ name }}</slot>
        </th>
        <td v-for="(column, index) in columns" :key="index" :class="column.kind">
          <slot name="cell" :item="name" :column>
            <SheetValue class="calculated">{{ column.valueOf(name) }}</SheetValue>
          </slot>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
th {
  white-space: nowrap;
}

td {
  text-align: center;
}

.name {
  text-align: left;
}

.group {
  border-bottom: 2px solid var(--field-line);
  color: var(--ink-soft);
  font-size: 0.75rem;

  & + .group {
    border-left: 0.5rem solid var(--sheet);
  }
}

/* 和の列の見出し */
.caption.equals {
  font-weight: bold;
}

td.main {
  background: var(--tint);
  color: var(--main-text);
  font-size: 1.125rem;
}

td.result {
  font-size: 1rem;
}
</style>
