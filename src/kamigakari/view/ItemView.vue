<script setup lang="ts">
import { inject } from "vue";
import LabeledField from "../../components/LabeledField.vue";
import { disclosureKey } from "../../sheet/mask";
import SheetValue from "../../sheet/SheetValue.vue";
import type { ShownItem } from "../items";
import "../items.css";

/** 装備品 1 つ。見せる欄は、空なら出さない。default はいちばん下に置く */
const { fields } = defineProps<ShownItem>();

const isDisclosed = inject(disclosureKey)!;
const shownFields = fields.filter(({ value }) => value !== "" || !isDisclosed());
</script>

<template>
  <article :class="['item', { unequipped: !equipped }]">
    <div class="line">
      <span v-if="!equipped" class="tag">未装備</span>
      <b><SheetValue :text="name" :length="[6, 14]" /></b>
      <span v-if="kind" class="caption"><SheetValue :text="kind" /></span>
    </div>
    <div class="line">
      <LabeledField v-for="{ label, value } in shownFields" :key="label" :label>
        <SheetValue :text="String(value)" />
      </LabeledField>
    </div>
    <div v-for="(effect, index) in effects" :key="index" class="line effect">
      <b><SheetValue :text="effect.name" /></b>
      <SheetValue :text="effect.description" :length="[10, 20]" />
      <span v-for="({ label, value }, i) in effect.bonuses" :key="i" class="tag">
        {{ label }} {{ value }}
      </span>
      <span v-for="{ label, value } in effect.fields" :key="label" class="caption">
        {{ label }} <SheetValue :text="String(value)" />
      </span>
    </div>
    <slot></slot>
  </article>
</template>

<style scoped>
article {
  padding-inline: var(--space);
}

.line {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space);
  align-items: baseline;
}
</style>
