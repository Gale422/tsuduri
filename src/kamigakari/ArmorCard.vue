<script setup lang="ts">
import LabeledField from "../components/LabeledField.vue";
import NumberField from "../components/NumberField.vue";
import ItemCard from "./ItemCard.vue";
import PriceAndReference from "./PriceAndReference.vue";
import type { Armor } from "./sheet";
import { armorValueNames } from "./terms";

/** 鎧 1 つ。start は左端に、end は右端に置く */
const armor = defineModel<Armor>({ required: true });
</script>

<template>
  <ItemCard v-model="armor" kind="鎧">
    <template #start><slot name="start"></slot></template>
    <template #end><slot name="end"></slot></template>

    <LabeledField label="名称" class="name">
      <input v-model="armor.name" type="text" aria-label="鎧の名称" />
    </LabeledField>
    <LabeledField v-for="name in armorValueNames" :key="name" :label="name" class="value">
      <NumberField v-model="armor.values[name]" :label="`鎧の${name}`" />
    </LabeledField>
    <PriceAndReference v-model="armor" kind="鎧" />
  </ItemCard>
</template>

<style scoped>
.name {
  --basis: 12em;

  flex-grow: 2;

  input {
    font-weight: bold;
  }
}

.value {
  flex: none;
  align-items: center;
  width: 4.2em;
}
</style>
