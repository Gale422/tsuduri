<script setup lang="ts">
import { sheetUrl } from "../../src/common/address";
import type { ListOpening } from "../../src/sheet/list";
import { commonColumns, commonConditions } from "../../src/sheet/list-search";
import type { Column, Condition, ShownRow } from "../../src/sheet/list-search";
import NameCell from "../../src/sheet/NameCell.vue";
import PlayerCell from "../../src/sheet/PlayerCell.vue";
import SavedAtCell from "../../src/sheet/SavedAtCell.vue";
import SheetList from "../../src/sheet/SheetList.vue";
import TagCell from "../../src/sheet/TagCell.vue";
import { sampleGame } from "./game";
import type { SampleListValues } from "./game";

/** 見本のゲームのシートの一覧画面 */
defineProps<{ opening: ListOpening<SampleListValues>; query: URLSearchParams }>();

type Row = ShownRow<SampleListValues>;

const conditions: Condition<Row>[] = [
  ...commonConditions,
  {
    name: "speed-min",
    label: "速さの下限",
    type: "number",
    matches: ({ speed = NaN }, value) => speed >= Number(value),
    describe: (value) => `速さ${value}以上`,
  },
  {
    name: "parity",
    label: "速さの偶奇",
    choices: ["偶数", "奇数"],
    matches: ({ speed = NaN }, value) => speed % 2 === (value === "偶数" ? 0 : 1),
    describe: (value) => `速さが${value}`,
  },
];

const columns: Column<Row>[] = [
  commonColumns.name,
  commonColumns.player,
  { title: "速さ", sort: { name: "speed", descending: true, key: ({ speed }) => speed } },
  commonColumns.tags,
  commonColumns.savedAt,
];
</script>

<template>
  <SheetList v-slot="{ row }" v-bind="sampleGame" :opening :columns :conditions :query>
    <NameCell :row :url="sheetUrl(sampleGame.game, row.id)" />
    <PlayerCell :player="row.player" />
    <td>{{ row.speed }}</td>
    <TagCell :tags="row.tags" />
    <SavedAtCell :saved-at="row.savedAt" />
  </SheetList>
</template>
