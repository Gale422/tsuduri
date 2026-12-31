<script setup lang="ts">
import { computed } from "vue";
import SectionBox from "../components/SectionBox.vue";
import ThousandsField from "../components/ThousandsField.vue";
import { moneyText } from "./money";
import type { Money } from "./money";

/**
 * 所持金を書くセクション。total は計算した額、unit は通貨の単位。
 * default は計算で足す値の並びで、後ろに「＝」と計算した額を続ける
 */
const { total } = defineProps<{ id: string; title: string; total: number; unit: string }>();
const money = defineModel<Money>({ required: true });

/** 自動計算をやめる時は、計算した額を入力欄に残す */
const auto = computed({
  get: () => money.value.auto,
  set(next) {
    if (!next) money.value.amount = String(total);
    money.value.auto = next;
  },
});
</script>

<template>
  <SectionBox :id :title>
    <div class="money">
      <input v-if="auto" type="text" readonly :value="moneyText(money, total)" :aria-label="title" />
      <ThousandsField v-else v-model="money.amount" :label="title" />
      <span>{{ unit }}</span>
      <label class="chip">
        <input v-model="auto" type="checkbox" />
        自動計算
      </label>
      <span class="caption"><slot></slot> ＝ {{ total.toLocaleString() }}</span>
    </div>
  </SectionBox>
</template>

<style scoped>
.money {
  display: flex;
  flex-wrap: wrap;
  gap: var(--gap) 0.6em;
  align-items: center;
}

.money > input {
  width: 8em;
  height: 2.25rem;
  font-size: 1.2rem;
  font-weight: bold;
  text-align: right;
}
</style>
