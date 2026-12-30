<script setup lang="ts" generic="Values extends CommonListValues">
import { isLoggedIn, loginUrl } from "../account/login";
import SiteHeader from "../account/SiteHeader.vue";
import { pageTitle } from "../common/page-title";
import { searchWith } from "../common/query";
import LabeledField from "../components/LabeledField.vue";
import PageFooter from "../components/PageFooter.vue";
import PageLinks from "../components/PageLinks.vue";
import { newSheetUrl } from "../common/address";
import type { CommonListValues, ListOpening } from "./list";
import { commonColumns, shownRowsOf, sorted } from "./list-search";
import type { Column, Condition, ShownRow } from "./list-search";

/**
 * シートの一覧画面。opening の行のうち、query の条件に合う行を並べ替えてページに分ける。
 * query はアドレスの「?」からの項目。スロットは表の 1 行のセルで、列の幅は CSS の変数 --columns で決める
 */
const { game, gameName, opening, columns, conditions, query } = defineProps<{
  /** ゲームの略した名前 */
  game: string;
  gameName: string;
  /** 権利表記 */
  rights: string;
  opening: ListOpening<Values>;
  columns: readonly Column<ShownRow<Values>>[];
  conditions: readonly Condition<ShownRow<Values>>[];
  query: URLSearchParams;
}>();
defineSlots<{ default(slotProps: { row: ShownRow<Values> }): unknown }>();

const pageSize = 100;

const loggedIn = isLoggedIn();
const mylist = query.has("mylist");
const valueOf = (name: string) => query.get(name)?.trim() ?? "";

const used = conditions
  .map((condition) => ({ ...condition, value: valueOf(condition.name) }))
  .filter(({ value }) => value !== "");
const summary = used.map(({ describe, value }) => describe(value));
document.title = pageTitle([...(mylist ? ["マイリスト"] : []), ...summary].join(" "), gameName);

/** 並べ替えを選んでいない時の順 */
const firstSort: NonNullable<Column<ShownRow<Values>>["sort"]> = commonColumns.savedAt.sort;
const sorts = columns.flatMap(({ sort }) => sort ?? []);
const sort = sorts.find(({ name }) => name === valueOf("sort")) ?? firstSort;
/** 今の並べ替えの列の、並ぶ向き。ほかの列なら undefined */
const directionOf = (column: Column<ShownRow<Values>>) =>
  column.sort === sort ? (sort.descending ? "descending" : "ascending") : undefined;
const matching = shownRowsOf(opening).filter((row) =>
  used.every(({ matches, value }) => matches(row, value)),
);
// 値が同じ行は、並べ替えを選んでいない時の順に並べる
const found = sorted(sorted(matching, firstSort), sort);

const last = Math.max(Math.ceil(found.length / pageSize), 1);
const page = Math.min(Math.max(Math.trunc(Number(valueOf("page"))) || 1, 1), last);
const shown = found.slice((page - 1) * pageSize, page * pageSize);
const urlOfPage = (each: number) => searchWith(query, { page: String(each) });

/** 何も書いていない項目を、アドレスに書かない */
function dropEmpty({ formData }: FormDataEvent) {
  for (const [name, value] of [...formData]) {
    if (value === "") formData.delete(name);
  }
}
</script>

<template>
  <div>
    <SiteHeader :game="{ game, gameName }">
      <template #here>
        <h1 class="place crumb">{{ mylist ? "マイリスト" : "キャラクター一覧" }}</h1>
      </template>
      <template #tools>
        <a class="plain" :href="loggedIn ? newSheetUrl(game) : loginUrl(game)">新規作成</a>
      </template>
    </SiteHeader>

    <main>
      <details>
        <summary>検索</summary>
        <form class="wrap" @formdata="dropEmpty">
          <label v-if="loggedIn" class="full">
            <input type="checkbox" name="mylist" value="1" :checked="mylist" /> マイリスト内を検索
          </label>
          <LabeledField v-for="{ name, label, type, choices } in conditions" :key="name" :label>
            <select v-if="choices" :name :aria-label="label" :value="valueOf(name)">
              <option></option>
              <option v-for="choice in choices" :key="choice">{{ choice }}</option>
            </select>
            <input
              v-else
              :type="type ?? 'text'"
              :name
              :aria-label="label"
              :value="valueOf(name)"
            />
          </LabeledField>
          <button type="submit" class="plain">検索</button>
        </form>
      </details>
      <p v-if="summary.length > 0">検索結果：{{ summary.join("／") }}</p>
      <p>{{ found.length }} 件</p>

      <PageLinks :page :last :url-of="urlOfPage" />
      <div class="scroller">
        <table class="grid-table">
          <thead>
            <tr class="grid-row">
              <th v-for="column in columns" :key="column.title" :aria-sort="directionOf(column)">
                <a
                  v-if="column.sort"
                  :href="searchWith(query, { sort: column.sort.name, page: '' })"
                  >{{ column.title }}</a
                >
                <template v-else>{{ column.title }}</template>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in shown" :key="row.id" class="grid-row">
              <slot :row></slot>
            </tr>
          </tbody>
        </table>
      </div>
      <PageLinks :page :last :url-of="urlOfPage" />
    </main>

    <PageFooter :text="rights" />
  </div>
</template>

<style scoped>
main {
  display: flex;
  flex-direction: column;
  gap: var(--space);
  padding: 2dvh 2vw;
}

h1 {
  margin: 0;
}

details {
  padding: var(--gap) var(--space);
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 1.5);
  background: var(--sheet);
}

summary {
  color: var(--main-text);
  font-weight: bold;
  cursor: pointer;
}

.wrap {
  --basis: 10em;

  padding-top: var(--gap);

  & > .plain {
    flex: none;
  }

  /* ボタンの下の余白と同じだけ空けて、欄とボタンの下の端をそろえる */
  & > :not(.plain) {
    margin-bottom: var(--gap);
  }
}

main > p {
  margin: 0;
}

/* 画面の幅が足りない時は、表だけを横にずらして見る */
.scroller {
  overflow-x: auto;
  border: 1px solid var(--line);
  background: var(--sheet);
}

table {
  gap: 0;
  min-width: fit-content;
}

thead,
tbody {
  display: contents;
}

tr {
  position: relative;
  align-items: center;

  tbody > &:nth-child(odd) {
    background: var(--tint);
  }

  tbody > &:hover {
    outline: 2px solid var(--main-text);
    outline-offset: -2px;
  }
}

:slotted(td) {
  min-width: 0;
  padding: 0.35rem 0.5rem;
  overflow-wrap: anywhere;
}

th {
  padding: 0.4rem 0.5rem;
  border-bottom: 2px solid var(--main-text);
  font-weight: normal;
  text-align: left;
  white-space: nowrap;

  a {
    color: var(--main-text);
  }

  &[aria-sort] a {
    font-weight: bold;
  }

  &[aria-sort="ascending"]::after {
    content: " ▲";
  }

  &[aria-sort="descending"]::after {
    content: " ▼";
  }
}
</style>
