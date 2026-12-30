<script setup lang="ts">
import AmountField from "../components/AmountField.vue";
import IconButton from "../components/IconButton.vue";
import NumberField from "../components/NumberField.vue";
import { removeRow } from "../components/removal";
import SuggestedText from "../components/SuggestedText.vue";
import WrappingText from "../components/WrappingText.vue";
import { emptyBonus } from "./sheet";
import type { ItemEffect } from "./sheet";
import { bonusTargetGroups, limitSuggestions } from "./terms";

/** 追加効果 1 つの欄。start は左端に、end は右端に置く */
const effect = defineModel<ItemEffect>({ required: true });
defineSlots<{ start(): unknown; end(): unknown }>();
</script>

<template>
  <div class="effect">
    <slot name="start"></slot>
    <div class="wrap fields">
      <input v-model="effect.name" type="text" aria-label="追加効果の名称" placeholder="追加効果の名称" />
      <WrappingText
        v-model="effect.description"
        class="description"
        label="追加効果の効果"
        placeholder="効果"
      />
      <SuggestedText
        v-model="effect.limit"
        class="limit"
        label="追加効果の制限"
        placeholder="制限"
        :suggestions="limitSuggestions"
      />
      <span class="price">
        <AmountField v-model="effect.price" label="追加効果の価格" placeholder="価格" /> G
      </span>
    </div>
    <div class="bonuses">
      <span v-for="(bonus, index) in effect.bonuses" :key="index" class="bonus">
        <select v-model="bonus.target" aria-label="修正する値">
          <option value="">修正なし</option>
          <optgroup v-for="{ label, targets } in bonusTargetGroups" :key="label" :label>
            <option v-for="target in targets" :key="target">{{ target }}</option>
          </optgroup>
        </select>
        <NumberField v-model="bonus.value" label="修正の値" :disabled="bonus.target === ''" />
        <IconButton
          v-if="effect.bonuses.length > 1"
          icon="remove"
          label="修正を削除"
          @click="removeRow(effect.bonuses, index, emptyBonus())"
        />
      </span>
      <button type="button" class="plain" @click="effect.bonuses.push(emptyBonus())">
        ＋ 修正
      </button>
    </div>
    <div class="end"><slot name="end"></slot></div>
  </div>
</template>

<style scoped>
/* 1 段目は左端と欄と右端の 3 列で、2 段目に修正を置く */
.effect {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 0 var(--gap);
  align-items: start;
}

.fields {
  align-items: start;
}

.limit,
.price {
  flex: none;
}

.description {
  --basis: 16em;

  flex-grow: 3;
}

/* 「1セッション中1回」が収まる幅 */
.limit {
  width: 10.5em;
}

.price input {
  width: 4.5em;
}

.bonuses {
  display: flex;
  flex-wrap: wrap;
  grid-area: 2 / 2;
  gap: 0 var(--gap);
}

/* 上下の余白は、隣のボタンとそろえる */
.bonus {
  display: flex;
  margin: var(--gap) 0;

  select {
    width: auto;
  }

  input {
    width: 3.6em;
  }

  input:disabled {
    opacity: 0.35;
  }
}

.plain {
  font-size: 0.75rem;
}

.end {
  grid-area: 1 / 3;
}
</style>
