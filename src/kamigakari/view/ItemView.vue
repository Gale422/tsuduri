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
    <div v-if="effects.length > 0" class="effects">
      <div v-for="(effect, index) in effects" :key="index" class="effect">
        <div class="line">
          <b><SheetValue :text="effect.name" /></b>
          <div v-if="effect.bonuses.length > 0" class="line bonuses">
            <span v-for="({ label, value }, i) in effect.bonuses" :key="i" class="tag">
              {{ label }} {{ value }}
            </span>
          </div>
        </div>
        <span v-for="{ label, value } in effect.fields" :key="label" class="caption">
          <template v-if="value !== ''">{{ label }} <SheetValue :text="String(value)" /></template>
        </span>
        <div class="description">
          <SheetValue :text="effect.description" :length="[10, 20]" />
        </div>
      </div>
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

/* 名称と修正の列と、その右に置く 2 つの欄の列。どの追加効果でも同じ位置にそろえる */
.effects {
  display: grid;
  grid-template-columns: minmax(min-content, 1fr) auto max-content;
  gap: var(--gap) var(--space);
}

.effect {
  display: grid;
  grid-template-columns: subgrid;
  grid-column: 1 / -1;
  row-gap: 0;
  align-items: baseline;

  > .line {
    min-width: 6em;
  }

  .caption {
    text-align: right;
  }
}

/* いちばん長い修正が名称の右に入る幅があれば、折り返した続きも名称の右に置く */
.bonuses {
  flex: 1 1 min-content;
  white-space: nowrap;
}

.description {
  grid-column: 1 / -1;
}
</style>
