<script setup lang="ts">
import { computed } from "vue";
import LabeledField from "../components/LabeledField.vue";
import NumberField from "../components/NumberField.vue";
import SuggestedText from "../components/SuggestedText.vue";
import AttackSummary from "./AttackSummary.vue";
import "./combat.css";
import ItemCard from "./ItemCard.vue";
import { gripsOf, weaponTextsOf } from "./items";
import PriceAndReference from "./PriceAndReference.vue";
import { hasTwoGrips, isMarkedGun, isWeapon } from "./sheet";
import type { HandItem } from "./sheet";
import {
  armorValueNames,
  attackKindOf,
  attackNamesOf,
  handItemKinds,
  meleeShapes,
  usages,
} from "./terms";
import type { Attack, Totals } from "./totals";

/**
 * 武器か盾 1 つ。attack はこの武器の武器攻撃の値、dice は判定のダイス数。
 * start は左端に、end は右端に置く
 */
defineProps<{ attack?: Attack; dice: Totals["dice"] }>();
const item = defineModel<HandItem>({ required: true });

const attackNames = computed(() =>
  isWeapon(item.value) ? attackNamesOf[item.value.kind] : undefined,
);
const attackColor = computed(() => attackNames.value && attackKindOf[attackNames.value.check]);
const texts = computed(() => (isWeapon(item.value) ? weaponTextsOf(item.value.kind) : []));
const grips = computed(() => (isWeapon(item.value) ? gripsOf(item.value) : []));
</script>

<template>
  <ItemCard v-model="item" kind="武器・盾">
    <template #start><slot name="start"></slot></template>
    <template #end><slot name="end"></slot></template>

    <LabeledField label="種別" class="choice">
      <select v-model="item.kind" aria-label="武器・盾の種別">
        <option v-for="choice in handItemKinds" :key="choice">{{ choice }}</option>
      </select>
    </LabeledField>
    <LabeledField v-if="item.kind === '肉弾武器'" label="形状" class="choice">
      <SuggestedText v-model="item.shape" label="武器の形状" :suggestions="meleeShapes" />
    </LabeledField>
    <template v-if="item.kind === '射撃武器'">
      <LabeledField label="名称の※" class="choice">
        <select v-model="item.marked" aria-label="名称の※">
          <option :value="false">なし</option>
          <option :value="true">あり</option>
        </select>
      </LabeledField>
      <LabeledField v-if="isMarkedGun(item)" label="戦闘値の物D" class="choice">
        <select v-model="item.addsBattleDamage" aria-label="戦闘値の物D">
          <option :value="false">足さない</option>
          <option :value="true">足す</option>
        </select>
      </LabeledField>
    </template>
    <LabeledField label="用法" class="choice">
      <select v-model="item.usage" aria-label="武器・盾の用法">
        <option v-for="usage in usages" :key="usage">{{ usage }}</option>
      </select>
    </LabeledField>
    <LabeledField v-if="hasTwoGrips(item)" label="装備方法" class="choice">
      <select v-model="item.heldInBothHands" aria-label="装備方法">
        <option :value="false">片手</option>
        <option :value="true">両手</option>
      </select>
    </LabeledField>
    <LabeledField label="名称" class="name">
      <input v-model="item.name" type="text" aria-label="武器・盾の名称" />
    </LabeledField>

    <template #details>
      <template v-if="attackNames">
        <LabeledField v-for="{ key, label } in texts" :key="key" :label class="text">
          <input v-model="item[key]" type="text" :aria-label="`武器の${label}`" />
        </LabeledField>
        <LabeledField :label="attackNames.check" :class="['value', attackColor]">
          <NumberField v-model="item.check" :label="`武器の${attackNames.check}`" />
        </LabeledField>
        <template v-for="{ damage, initiative, modifiers } in grips" :key="damage">
          <LabeledField :label="damage" :class="['value', attackColor]">
            <NumberField v-model="modifiers.damage" :label="`武器の${damage}`" />
          </LabeledField>
          <LabeledField :label="initiative" class="value">
            <NumberField v-model="modifiers.initiative" :label="`武器の${initiative}`" />
          </LabeledField>
        </template>
      </template>
      <template v-else>
        <LabeledField v-for="name in armorValueNames" :key="name" :label="name" class="value">
          <NumberField v-model="item.values[name]" :label="`盾の${name}`" />
        </LabeledField>
      </template>
      <PriceAndReference v-model="item" kind="武器・盾" />
    </template>

    <template #summary>
      <AttackSummary v-if="attack" :attack :dice />
    </template>
  </ItemCard>
</template>

<style scoped>
.choice {
  flex: none;
  width: 6.5em;
}

.name {
  --basis: 12em;

  input {
    font-weight: bold;
  }
}

.text {
  --basis: 5.5em;
}

/* 項目名が 1 行に収まる幅にする */
.value {
  flex: none;
  align-items: center;
  min-width: 5.5em;
  padding: 0 0.15rem;
  border-radius: var(--radius);

  input {
    width: 0;
    min-width: 100%;
  }
}
</style>
