<script setup lang="ts">
import AmountField from "../components/AmountField.vue";
import LabeledField from "../components/LabeledField.vue";
import type { Item } from "./sheet";
import { referenceExample } from "./terms";

/** 装備品の価格と参照の欄。kind は装備品の種類で、読み上げの名前に使う */
defineProps<{ kind: string }>();
const item = defineModel<Item>({ required: true });
</script>

<template>
  <LabeledField label="価格" class="price">
    <AmountField v-model="item.price" :label="`${kind}の価格`" />
  </LabeledField>
  <LabeledField label="参照" class="reference">
    <input
      v-model="item.reference"
      type="text"
      :aria-label="`${kind}の参照`"
      :placeholder="referenceExample"
    />
  </LabeledField>
</template>

<style scoped>
.price {
  flex: none;
  width: 5.2em;
}

/* 本とページが収まる幅 */
.reference {
  --grow: 0;
  --basis: 11em;
}
</style>
