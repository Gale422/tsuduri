<script setup lang="ts">
import { moveRow } from "../common/rows";
import IconButton from "../components/IconButton.vue";
import LabeledField from "../components/LabeledField.vue";
import { removeRow } from "../components/removal";
import { useReorder } from "../components/reorder";
import WrappingText from "../components/WrappingText.vue";
import ItemEffectRow from "./ItemEffectRow.vue";
import "./items.css";
import { emptyItemEffect } from "./sheet";
import type { Item } from "./sheet";

/**
 * 装備品 1 つの、どの種類にもある欄。kind は装備品の種類で、読み上げの名前に使う。
 * start は左端に、end は右端に、default はその間に置き、幅が足りない時は default をその下に置く。
 * details は次の行に、summary は追加効果を足すボタンの右に置く
 */
defineProps<{ kind: string }>();
const item = defineModel<Item>({ required: true });
defineSlots<{
  start(): unknown;
  default(): unknown;
  details(): unknown;
  summary(): unknown;
  end(): unknown;
}>();

const { row, handle } = useReorder((from, to) => moveRow(item.value.effects, from, to));
</script>

<template>
  <article :class="['item', { unequipped: !item.equipped }]">
    <div class="line">
      <slot name="start"></slot>
      <label class="chip">
        <input v-model="item.equipped" type="checkbox" aria-label="装備" />
        {{ item.equipped ? "装備中" : "未装備" }}
      </label>
    </div>
    <div class="wrap fields"><slot></slot></div>
    <div v-if="$slots.details" class="wrap"><slot name="details"></slot></div>
    <LabeledField label="備考">
      <WrappingText v-model="item.memo" :label="`${kind}の備考`" />
    </LabeledField>

    <ItemEffectRow
      v-for="(effect, index) in item.effects"
      :key="index"
      :model-value="effect"
      v-bind="row(index)"
    >
      <template #start>
        <IconButton icon="handle" label="追加効果をドラッグで並べ替え" v-bind="handle(index)" />
      </template>
      <template #end>
        <IconButton
          icon="remove"
          label="追加効果を削除"
          @click="removeRow(item.effects, index, emptyItemEffect(effect))"
        />
      </template>
    </ItemEffectRow>

    <div class="line bottom">
      <button type="button" class="add" @click="item.effects.push(emptyItemEffect())">
        ＋ 追加効果を足す
      </button>
      <slot name="summary"></slot>
    </div>
    <div class="line end"><slot name="end"></slot></div>
  </article>
</template>

<style scoped>
/* 1 段目は左端と欄と右端の 3 列で、ほかの段は全部の幅を使う */
.item {
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: end;

  & > * {
    grid-column: 1 / -1;
  }

  & > .line:first-child {
    grid-area: 1 / 1;
  }

  & > .fields {
    grid-area: 1 / 2;

    /* 幅が足りない時は、左端と右端の下に欄を並べる */
    @container (width < 64em) {
      grid-area: 2 / 1 / auto / -1;
    }
  }

  & > .end {
    grid-area: 1 / 3;
  }
}

.line {
  display: flex;
  gap: var(--gap);
  align-items: end;

  &.bottom {
    flex-wrap: wrap;
    align-items: center;
  }
}

.add {
  flex: none;
  height: 1.7rem;
  font-size: 0.8rem;
}
</style>
