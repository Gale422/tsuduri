<script setup lang="ts">
import { computed } from "vue";
import EditableRows from "../components/EditableRows.vue";
import IconButton from "../components/IconButton.vue";
import LabeledField from "../components/LabeledField.vue";
import SectionBox from "../components/SectionBox.vue";
import type { Calculated } from "./output";
import { presetOf, variableLines } from "./palette";
import { emptyStatus, firstColorOf, palettePlaces } from "./unit";
import type { UnitSettings } from "./unit";

/** コマの設定の入力欄。characterName は表示名が未入力の時の名前、calculated はシートの値から決まるもの */
const { characterName } = defineProps<{ characterName: string; calculated: Calculated }>();
const unit = defineModel<UnitSettings>({ required: true });

const color = computed(() => firstColorOf(unit.value.color));
const speaker = computed(() => unit.value.displayName || characterName || "（名称未入力）");

const backgrounds = [
  { name: "明るい背景", code: "#ffffff" },
  { name: "暗い背景", code: "#22252b" },
];
</script>

<template>
  <p class="note">
    このタブの内容は、「出力」で作るユニット(コマ)に使います。どのオンラインセッションツールでも共通です。
  </p>
  <SectionBox id="unit-name" title="表示名・発言者色">
    <div class="wrap names">
      <LabeledField label="表示名">
        <input
          v-model="unit.displayName"
          type="text"
          aria-label="表示名"
          :placeholder="characterName || 'キャラクター名'"
        />
        <span class="note">入力すると、キャラクター名の代わりにコマの名前になります。</span>
      </LabeledField>
      <LabeledField label="発言者色">
        <input
          v-model="unit.color"
          type="text"
          aria-label="発言者色"
          placeholder="#336699"
          :aria-invalid="color === undefined"
        />
        <span class="note">
          カラーコード（#RRGGBB）で入力します。カンマ区切りで複数入力すると、ユドナリウムにはすべて、ココフォリアには先頭の
          1 色を出力します。
        </span>
      </LabeledField>
      <div class="previews">
        <p v-for="{ name, code } in backgrounds" :key="name" :style="{ background: code }">
          <small>{{ name }}</small>
          <b :style="{ color: color || '#808080' }">{{ speaker }}</b>
        </p>
      </div>
    </div>
  </SectionBox>

  <SectionBox id="unit-status" title="ステータス">
    <div class="grid-table statuses">
      <div v-for="(value, name) in calculated.statuses" :key="name" class="grid-row">
        <b>{{ name }}</b>
        <input type="text" readonly :value :aria-label="`${name}のステータス`" />
        <label class="option">
          <input v-model="unit.hiddenStatuses" type="checkbox" :value="name" />
          出力しない
        </label>
      </div>
      <EditableRows v-model="unit.statuses" name="ステータス" :blank="emptyStatus">
        <template #default="{ item, row, handle, remove }">
          <div v-bind="row" class="grid-row">
            <IconButton v-bind="handle" />
            <input
              v-model="item.label"
              type="text"
              aria-label="ステータスのラベル"
              placeholder="ラベル"
            />
            <input
              v-model="item.value"
              type="text"
              aria-label="ステータスの値"
              placeholder="値（例: 3/3）"
            />
            <IconButton v-bind="remove" />
          </div>
        </template>
      </EditableRows>
    </div>
    <p class="note">
      行を追加すると、好きなステータスをコマに足せます。最大値がある場合は「100/100」の形式で入力します。ツールによっては数値しか使用できません。
    </p>
  </SectionBox>

  <SectionBox id="unit-palette" title="チャットパレット">
    <p class="note">
      コマのチャットパレットになります。手動パレットが未入力の間は、プリセットをそのまま使います。
    </p>
    <div class="wrap palettes">
      <div>
        <label class="place">
          <span>手動パレットの配置</span>
          <select v-model="unit.palettePlace">
            <option v-for="{ value, label } in palettePlaces" :key="value" :value>{{ label }}</option>
          </select>
        </label>
        <textarea
          v-model="unit.palette"
          class="code"
          aria-label="手動パレット"
          placeholder="未入力の場合はプリセットを使用します"
        ></textarea>
        <h3>デフォルト変数（自動的に末尾に出力されます）</h3>
        <textarea
          readonly
          class="code"
          aria-label="デフォルト変数"
          :value="variableLines(calculated.variables)"
        ></textarea>
        <label class="option">
          <input v-model="unit.outputsAllVariables" type="checkbox" />
          全てのデフォルト変数を出力する
        </label>
        <p class="note">
          チェックを入れない場合は、パレットの中で使っている変数だけを出力します。ココフォリア用のコマには、いつも全ての変数を出力します。
        </p>
      </div>
      <div>
        <h3>プリセット（見本またはコピーペースト用）</h3>
        <textarea
          readonly
          class="code"
          aria-label="プリセット"
          :value="presetOf(unit, calculated)"
        ></textarea>
        <label class="option">
          <input v-model="unit.usesVariables" type="checkbox" />
          デフォルト変数を使う
        </label>
        <label class="option">
          <input v-model="unit.plainText" type="checkbox" />
          ルビなどテキスト装飾の構文を取り除く
        </label>
      </div>
    </div>
  </SectionBox>

  <SectionBox id="unit-palette-help" title="チャットパレットとは？">
    <p>
      よく使うセリフやダイスの式を前もって並べておき、セッション中に選ぶだけでチャット欄に入れられる機能です。多くのオンラインセッションツールにあります。
    </p>
    <p>
      操作の仕方はツールによって違いますが、1 行がひとまとまりになることと、<code>//変数名=値</code>
      で決めた値を <code>{変数名}</code> で呼び出せることは、どのツールでもほぼ同じです。
    </p>
  </SectionBox>
</template>

<style scoped>
.wrap {
  gap: var(--space) calc(var(--space) * 1.5);
  align-items: start;
}

.names {
  --basis: 18em;
}

.palettes {
  --basis: 24em;

  margin-top: var(--space);
}

.previews {
  display: flex;
  flex-direction: column;
  gap: var(--gap);

  p {
    display: flex;
    gap: 1em;
    align-items: baseline;
    margin: 0;
    padding: 0.4em 0.9em;
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }

  small {
    color: #808080;
  }
}

.statuses {
  --columns: auto 1fr 1fr auto;

  max-width: 40em;

  .grid-row {
    align-items: center;
  }

  b {
    grid-column: 2;
  }
}

.option {
  display: flex;
  gap: var(--gap);
  align-items: center;
  padding: 0.2rem 0;
  cursor: pointer;

  input {
    accent-color: var(--main);
  }
}

.place {
  display: flex;
  gap: 0.7em;
  align-items: center;
  margin-bottom: var(--gap);
  white-space: nowrap;
}

h3 {
  margin: 0;
  font-size: 0.875rem;
  line-height: var(--control);
}

.palettes h3:first-child {
  margin-bottom: var(--gap);
}

.code {
  min-height: 30dvh;

  &:read-only {
    max-height: 60dvh;
    border-style: dotted;
    background: none;
  }
}
</style>
