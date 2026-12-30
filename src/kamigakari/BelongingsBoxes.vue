<script setup lang="ts">
import { computed, ref } from "vue";
import AmountField from "../components/AmountField.vue";
import EditableRows from "../components/EditableRows.vue";
import IconButton from "../components/IconButton.vue";
import LabeledField from "../components/LabeledField.vue";
import NumberField from "../components/NumberField.vue";
import SectionBox from "../components/SectionBox.vue";
import SuggestedText from "../components/SuggestedText.vue";
import ThousandsField from "../components/ThousandsField.vue";
import WrappingText from "../components/WrappingText.vue";
import TextBox from "../sheet/TextBox.vue";
import { groupedByKind } from "./belongings";
import { box } from "./boxes";
import SaleWindow from "./SaleWindow.vue";
import { emptyBelonging } from "./sheet";
import type { SheetContent } from "./sheet";
import { belongingKinds } from "./terms";
import type { Totals } from "./totals";

/** 所持金と所持品と収支履歴のセクション */
const { totals } = defineProps<{ totals: Totals }>();
const sheet = defineModel<SheetContent>("sheet", { required: true });

const total = computed(() => totals.gold.total.toLocaleString());

/** 自動計算をやめる時は、計算した所持金を入力欄に残す */
const auto = computed({
  get: () => sheet.value.gold.auto,
  set(next) {
    if (!next) sheet.value.gold.amount = String(totals.gold.total);
    sheet.value.gold.auto = next;
  },
});

/** 所持品を種別の順に並べ直す */
function gatherByKind() {
  sheet.value.belongings = groupedByKind(sheet.value.belongings).flatMap(({ items }) => items);
}

const isSelling = ref(false);

const headings = ["名称", "個数", "種別", "価格", "効果"];
</script>

<template>
  <SectionBox v-bind="box('gold')">
    <div class="gold">
      <input
        v-if="auto"
        type="text"
        readonly
        :value="total"
        aria-label="所持金"
      />
      <ThousandsField v-else v-model="sheet.gold.amount" label="所持金" />
      <span>G</span>
      <label class="chip">
        <input v-model="auto" type="checkbox" />
        自動計算
      </label>
      <span class="caption">
        セッション履歴の G {{ totals.gold.sessions.toLocaleString() }} ＋ 収支履歴
        {{ totals.gold.transactions.toLocaleString() }} ＝ {{ total }}
      </span>
    </div>
  </SectionBox>

  <SectionBox v-bind="box('belongings')">
    <template #tools>
      <button type="button" class="plain" @click="isSelling = true">所持品を売却</button>
      <button type="button" class="plain" @click="gatherByKind">種別ごとにまとめる</button>
    </template>
    <div class="grid-table stacks compact">
      <EditableRows v-model="sheet.belongings" name="所持品" :blank="emptyBelonging">
        <template #default="{ item, row, handle, remove }">
          <div v-bind="row" class="grid-row belonging">
            <IconButton v-bind="handle" />
            <LabeledField label="名称" class="name">
              <input v-model="item.name" type="text" aria-label="所持品の名称" />
            </LabeledField>
            <LabeledField label="個数" class="count">
              <NumberField v-model="item.count" label="所持品の個数" />
            </LabeledField>
            <LabeledField label="種別" class="kind">
              <SuggestedText
                v-model="item.kind"
                label="所持品の種別"
                :suggestions="belongingKinds"
              />
            </LabeledField>
            <LabeledField label="価格" class="price">
              <AmountField v-model="item.price" label="所持品の価格" />
            </LabeledField>
            <LabeledField label="効果" class="effect">
              <WrappingText v-model="item.effect" label="所持品の効果" />
            </LabeledField>
            <IconButton v-bind="remove" />
          </div>
        </template>
      </EditableRows>
      <div class="grid-row headings" aria-hidden="true">
        <span v-for="name in headings" :key="name" class="caption">{{ name }}</span>
      </div>
    </div>
    <p class="note">
      価格には 1 個の価格を書いてください。本で「×5」の価格になっている物は、5
      で割った額です（例：聖水×5 が 50G なら 10）。
    </p>
  </SectionBox>
  <SaleWindow v-if="isSelling" v-model:sheet="sheet" @close="isSelling = false" />

  <TextBox
    v-model="sheet.transactions"
    v-bind="box('transactions')"
    placeholder="例）購入した品::-500*2 / 素材の売却::+300"
  >
    <p class="note">
      「::」に続けて書いた金額が所持金に加減算されます。セッション履歴に記入された G
      は自動的に加算されます。
    </p>
  </TextBox>
</template>

<style scoped>
.gold {
  display: flex;
  flex-wrap: wrap;
  gap: var(--gap) 0.6em;
  align-items: center;
}

.gold > input {
  width: 8em;
  height: 2.25rem;
  font-size: 1.2rem;
  font-weight: bold;
  text-align: right;
}

.grid-table {
  --columns: auto minmax(10em, 1.2fr) 4em 7em 5em minmax(12em, 3fr) auto;
}

.belonging {
  padding-bottom: var(--gap);
  border-bottom: 1px solid var(--line);
}

.name {
  --basis: 10em;
}

.count {
  --basis: 4em;
}

.kind {
  --basis: 6em;
}

.price {
  --basis: 5em;
}

.effect {
  --basis: 16em;
}
</style>
