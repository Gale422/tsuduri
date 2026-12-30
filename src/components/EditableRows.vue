<script setup lang="ts" generic="T">
import { copyOf, moveRow } from "../common/rows";
import { removeRow } from "./removal";
import { useReorder } from "./reorder";

/**
 * 行の追加、削除、複製、並べ替えができる一覧。name は 1 行が表すものの名前。
 * blank は空の行を作り、引数の行があればそれと同じ種類の空の行を作る。
 * 行が limit 個以上の間は、追加のボタンを出さず、複製のボタンを押せなくする。
 * 行の要素に row、IconButton に handle と copy と remove をバインドする
 */
const {
  name,
  blank,
  limit = Infinity,
} = defineProps<{ name: string; blank: (row?: T) => T; limit?: number }>();
const rows = defineModel<T[]>({ required: true });
const { row, handle } = useReorder((from, to) => moveRow(rows.value, from, to));

const bindingsOf = (item: T, index: number) => ({
  item,
  index,
  row: row(index),
  handle: { icon: "handle" as const, label: "ドラッグで並べ替え", ...handle(index) },
  copy: {
    icon: "copy" as const,
    label: "複製",
    disabled: rows.value.length >= limit,
    onClick: () => rows.value.push(copyOf(item)),
  },
  remove: {
    icon: "remove" as const,
    label: `${name}を削除`,
    onClick: () => removeRow(rows.value, index, blank(item)),
  },
});

defineSlots<{ default(slotProps: ReturnType<typeof bindingsOf>): unknown }>();
</script>

<template>
  <template v-for="(item, index) in rows" :key="index">
    <slot v-bind="bindingsOf(item, index)"></slot>
  </template>
  <button
    v-if="rows.length < limit"
    type="button"
    class="add"
    :aria-label="`${name}を追加`"
    @click="rows.push(blank())"
  >
    ＋ {{ name }}を追加
  </button>
</template>
