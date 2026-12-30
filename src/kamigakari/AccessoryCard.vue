<script setup lang="ts">
import LabeledField from "../components/LabeledField.vue";
import SuggestedText from "../components/SuggestedText.vue";
import ItemCard from "./ItemCard.vue";
import PriceAndReference from "./PriceAndReference.vue";
import type { Accessory } from "./sheet";
import { accessoryParts } from "./terms";

/** 装飾 1 つ。start は左端に、end は右端に置く */
const accessory = defineModel<Accessory>({ required: true });
</script>

<template>
  <ItemCard v-model="accessory" kind="装飾">
    <template #start><slot name="start"></slot></template>
    <template #end><slot name="end"></slot></template>

    <LabeledField label="部位" class="part">
      <SuggestedText v-model="accessory.part" label="装飾の部位" :suggestions="accessoryParts" />
    </LabeledField>
    <LabeledField label="名称" class="name">
      <input v-model="accessory.name" type="text" aria-label="装飾の名称" />
    </LabeledField>
    <PriceAndReference v-model="accessory" kind="装飾" />
  </ItemCard>
</template>

<style scoped>
.part {
  flex: none;
  width: 6.5em;
}

.name {
  --basis: 12em;

  input {
    font-weight: bold;
  }
}
</style>
