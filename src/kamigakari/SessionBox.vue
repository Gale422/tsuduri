<script setup lang="ts">
import { numberOf } from "../common/number-field-value";
import EditableRows from "../components/EditableRows.vue";
import ExpressionField from "../components/ExpressionField.vue";
import IconButton from "../components/IconButton.vue";
import LabeledField from "../components/LabeledField.vue";
import SectionBox from "../components/SectionBox.vue";
import WrappingText from "../components/WrappingText.vue";
import { box } from "./boxes";
import { kamigakari } from "./game";
import { creationOf, emptySession } from "./sheet";
import type { SheetContent } from "./sheet";
import type { Totals } from "./totals";

/** セッション履歴のセクション。default は表と注記の下に置く */
defineProps<{ totals: Totals }>();
const sheet = defineModel<SheetContent>("sheet", { required: true });

const headings = {
  日付: "",
  タイトル: "",
  経験値: "number",
  G: "number",
  GM: "",
  参加者: "",
  備考: "memo",
};
</script>

<template>
  <SectionBox v-bind="box('sessions')">
    <div class="grid-table stacks">
      <div class="grid-row fixed">
        <b>
          キャラクター作成{{
            sheet.regulation.method === "level" ? `（LV${sheet.regulation.level}）` : ""
          }}
        </b>
        <LabeledField label="経験値" class="narrow number">
          {{ creationOf(sheet.regulation).exp.toLocaleString() }}
        </LabeledField>
        <LabeledField label="G" class="narrow number">
          {{ numberOf(sheet.regulation.gold).toLocaleString() }}
        </LabeledField>
      </div>
      <EditableRows v-model="sheet.sessions" name="セッション" :blank="emptySession">
        <template #default="{ item, row, handle, remove }">
          <div v-bind="row" class="grid-row session">
            <IconButton v-bind="handle" />
            <LabeledField label="日付">
              <input v-model="item.date" type="text" aria-label="セッションの日付" />
            </LabeledField>
            <LabeledField label="タイトル" class="wide">
              <input v-model="item.title" type="text" aria-label="セッションのタイトル" />
            </LabeledField>
            <LabeledField label="経験値" class="narrow">
              <ExpressionField
                v-model="item.exp"
                label="セッションの経験値"
                :rounding="kamigakari.rounding"
              />
            </LabeledField>
            <LabeledField label="G" class="narrow">
              <ExpressionField
                v-model="item.gold"
                label="セッションの G"
                :rounding="kamigakari.rounding"
              />
            </LabeledField>
            <LabeledField label="GM">
              <input v-model="item.gm" type="text" aria-label="GM" />
            </LabeledField>
            <LabeledField label="参加者" class="wide">
              <input v-model="item.members" type="text" aria-label="参加者" />
            </LabeledField>
            <WrappingText
              v-model="item.memo"
              class="memo"
              label="セッションの備考"
              placeholder="備考"
            />
            <IconButton v-bind="remove" class="last" />
          </div>
        </template>
      </EditableRows>
      <div class="grid-row fixed sum">
        <b>取得総計</b>
        <LabeledField label="経験値" class="narrow number">
          {{ totals.exp.gained.toLocaleString() }}
        </LabeledField>
        <LabeledField label="G" class="narrow number">
          {{ totals.gold.sessions.toLocaleString() }}
        </LabeledField>
      </div>
      <div class="grid-row example">
        <span class="caption full">記入例</span>
        <LabeledField label="日付" class="first">2026-01-01</LabeledField>
        <LabeledField label="タイトル" class="wide">第一話「記入例」</LabeledField>
        <LabeledField label="経験値" class="narrow number">100+20</LabeledField>
        <LabeledField label="G" class="narrow number">1000</LabeledField>
        <LabeledField label="GM">サンプルさん</LabeledField>
        <LabeledField label="参加者" class="wide">参加者</LabeledField>
      </div>
      <div class="grid-row headings" aria-hidden="true">
        <span v-for="(kind, name) in headings" :key="name" :class="['caption', kind]">{{ name }}</span>
      </div>
    </div>
    <p class="note">『経験値』欄と『G』欄は100+20など四則演算が有効です。</p>
    <slot></slot>
  </SectionBox>
</template>

<style scoped>
.grid-table {
  --columns:
    auto minmax(8.4em, 1fr) minmax(9em, 3fr) repeat(2, minmax(5em, 1.5fr)) minmax(6em, 1.3fr)
    minmax(8em, 2.4fr) auto;
}

/* 2 行で 1 件と分かるように、1 件ごとを枠で囲む */
.headings,
.session,
.fixed {
  padding: var(--gap);
  border: 1px solid var(--field-line);
  border-radius: var(--radius);
}

/* 見出しの項目を、下の入力欄と同じ幅の枠と文字の位置にそろえる */
.headings {
  background: var(--tint);

  .caption {
    padding: 0 0.5rem;
    border: 1px solid var(--field-line);
    border-radius: var(--radius);
  }
}

/* 折り返す時は、右に削除のボタンの幅を空けて 1 行全部を使う */
.memo {
  flex: 1 1 calc(100% - 2.5rem);
  grid-column: 2 / -2;
}

.last {
  grid-area: 1 / -2;
}

.narrow {
  --basis: 5em;
}

.wide {
  --basis: 12em;
}

.fixed {
  align-items: center;

  b {
    flex: 1 1 9em;
    grid-column: 2 / 4;
  }
}

.sum {
  font-size: 1.1rem;
  font-weight: bold;
}

.example {
  padding: var(--gap);
  border: 1px dashed var(--field-line);
  border-radius: var(--radius);
  color: var(--ink-soft);
  font-size: 0.8rem;
}

.first {
  grid-column: 2;
}
</style>
