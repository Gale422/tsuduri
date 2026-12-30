<script setup lang="ts">
import { sheetUrl } from "../common/address";
import type { ListOpening } from "../sheet/list";
import { commonColumns, commonConditions } from "../sheet/list-search";
import type { Column, Condition, ShownRow } from "../sheet/list-search";
import NameCell from "../sheet/NameCell.vue";
import PlayerCell from "../sheet/PlayerCell.vue";
import { genderSymbols } from "../sheet/profile";
import SavedAtCell from "../sheet/SavedAtCell.vue";
import SheetList from "../sheet/SheetList.vue";
import TagCell from "../sheet/TagCell.vue";
import { kamigakari } from "./game";
import type { ListValues } from "./list";

/** 神我狩のシートの一覧画面。query はアドレスの「?」からの項目 */
defineProps<{
  opening: ListOpening<ListValues>;
  query: URLSearchParams;
}>();

type Row = ShownRow<ListValues>;

const conditions: Condition<Row>[] = [
  ...commonConditions,
  {
    name: "race",
    label: "種族",
    matches: ({ race }, value) => race?.includes(value) ?? false,
    describe: (value) => `種族「${value}」`,
  },
  {
    name: "level-min",
    label: "世界干渉LVの下限",
    type: "number",
    matches: ({ level = NaN }, value) => level >= Number(value),
    describe: (value) => `世界干渉LV${value}以上`,
  },
  {
    name: "level-max",
    label: "世界干渉LVの上限",
    type: "number",
    matches: ({ level = NaN }, value) => level <= Number(value),
    describe: (value) => `世界干渉LV${value}以下`,
  },
  {
    name: "title",
    label: "称号",
    matches: ({ titles = [] }, value) =>
      value.split(/\s+/).every((word) => titles.some((title) => title.includes(word))),
    describe: (value) => `称号「${value}」`,
  },
  {
    name: "gender",
    label: "性別",
    choices: genderSymbols,
    matches: ({ 性別 }, value) => 性別 === value,
    describe: (value) => `性別「${value}」`,
  },
];

const columns: Column<Row>[] = [
  commonColumns.name,
  commonColumns.player,
  { title: "種族" },
  { title: "性別" },
  { title: "年齢" },
  { title: "世界干渉LV", sort: { name: "level", descending: true, key: ({ level }) => level } },
  { title: "経験値", sort: { name: "exp", descending: true, key: ({ exp }) => exp } },
  { title: "称号" },
  commonColumns.tags,
  { title: "最後に参加したセッション名" },
  commonColumns.savedAt,
];
</script>

<template>
  <SheetList
    v-slot="{ row }"
    class="list"
    v-bind="kamigakari"
    :opening
    :columns
    :conditions
    :query
  >
    <NameCell :row :url="sheetUrl(kamigakari.game, row.id)" />
    <PlayerCell :player="row.player" />
    <td>{{ row.race?.replace(/（.*）|［.*］/, "") }}</td>
    <td>{{ row.性別 }}</td>
    <td>{{ row.年齢 }}</td>
    <td class="number">{{ row.level }}</td>
    <td class="number">{{ row.exp?.toLocaleString() }}</td>
    <td>
      <div v-for="(title, index) in row.titles" :key="index">{{ title }}</div>
    </td>
    <TagCell :tags="row.tags" />
    <td>{{ row.session }}</td>
    <SavedAtCell :saved-at="row.savedAt" />
  </SheetList>
</template>

<style scoped>
.list {
  --columns: minmax(12em, 3fr) minmax(6em, 1.2fr) minmax(6em, 1.2fr) auto minmax(4em, auto) auto auto
    minmax(10.5em, 1.5fr) minmax(8em, 1.5fr) minmax(auto, 2fr) auto;
}
</style>
