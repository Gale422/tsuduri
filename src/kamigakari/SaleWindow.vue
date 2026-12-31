<script setup lang="ts">
import { computed, reactive, useTemplateRef } from "vue";
import { numberOf } from "../common/number-field-value";
import type { NumberFieldValue } from "../common/number-field-value";
import { sum } from "../common/records";
import AmountField from "../components/AmountField.vue";
import { vModal } from "../components/modal";
import NumberField from "../components/NumberField.vue";
import { goodsOf, isInRange, sell } from "./sale";
import type { SheetContent } from "./sheet";

/** シートの所持品と装備品から売る物を選んで売る窓。加わると開く。売るかやめると close を起こす */
const sheet = defineModel<SheetContent>("sheet", { required: true });
const emit = defineEmits<{ close: [] }>();

const rows = goodsOf(sheet.value).map((goods) =>
  reactive({ goods, count: "" as NumberFieldValue, salePrice: goods.salePrice }),
);
const sales = computed(() =>
  rows
    .map(({ goods, count, salePrice }) => ({
      goods,
      count: numberOf(count),
      salePrice: numberOf(salePrice),
    }))
    .filter(({ count }) => count > 0),
);
/** 個数と売値が範囲の中にある物の、売値の合計 */
const total = computed(() =>
  sum(sales.value.filter(isInRange).map(({ count, salePrice }) => count * salePrice)),
);

const form = useTemplateRef("form");

/** 個数と売値に誤りがなければ、売って窓を閉じる。誤りがあれば、その欄に理由を出す */
function decide() {
  if (!form.value!.reportValidity()) return;
  sell(sheet.value, sales.value);
  emit("close");
}
</script>

<template>
  <dialog v-modal aria-label="所持品を売却" @close="emit('close')">
    <!-- 欄で Enter キーを押しても売らない -->
    <form ref="form" @submit.prevent>
      <p v-if="rows.length === 0">売れる物がありません。</p>
      <template v-else>
        <p class="note">
          1 個の売値には、価格の半額（端数は切り上げ）が入ります。装備品は追加効果の価格も足した額の半額、消耗は 1 G、素材は価格のままです。違う額で売る時は書き換えてください。
        </p>
        <p class="note">
          本で「×5」の価格になっている消耗は、使用の有無に関わらず 1 組で 1 G です（残りが 5 個でも 3 個でも 1 G）。売却した後に、収支履歴の金額を直してください（例：聖水を 3 個売った時は「::+1*3」を「::+1」にする）。
        </p>
        <table class="sheet-table">
          <thead>
            <tr class="caption">
              <th>名称</th>
              <th>所持数</th>
              <th>売る個数</th>
              <th>1 個の売値</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in rows" :key="index">
              <th scope="row">
                {{ row.goods.name }} <span class="caption">{{ row.goods.kind }}</span>
              </th>
              <td>{{ row.goods.held }}</td>
              <td>
                <NumberField
                  v-model="row.count"
                  :label="`${row.goods.name}の売る個数`"
                  min="0"
                  :max="row.goods.held"
                  placeholder="0"
                />
              </td>
              <td class="price">
                <AmountField
                  v-model="row.salePrice"
                  :label="`${row.goods.name}の 1 個の売値`"
                  pattern="[0-9,]*"
                  title="0 以上の整数"
                  :required="numberOf(row.count) > 0"
                />
                G
              </td>
            </tr>
          </tbody>
        </table>
      </template>
      <div class="actions">
        <b>合計 {{ total.toLocaleString() }} G</b>
        <button type="button" class="plain" @click="emit('close')">やめる</button>
        <button type="button" class="plain" :disabled="sales.length === 0" @click="decide">
          売却する
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
dialog {
  width: 36rem;
}

p {
  margin: 0 0 var(--space);
}

th:first-child {
  text-align: left;
  overflow-wrap: anywhere;

  .caption {
    color: var(--ink-soft);
  }
}

thead th {
  white-space: nowrap;
}

td {
  text-align: center;
}

td:has(input) {
  width: 5.5em;
}

.price {
  white-space: nowrap;

  input {
    width: 4.5em;
  }
}

/* 物が多くて窓の中をスクロールしている間も、下に残す */
.actions {
  display: flex;
  position: sticky;
  bottom: calc(-1 * var(--space));
  align-items: center;
  padding: var(--space) 0;
  background: var(--sheet);

  b {
    margin-right: auto;
  }
}
</style>
