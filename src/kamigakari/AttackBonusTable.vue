<script setup lang="ts">
import { computed } from "vue";
import CalculationTable from "../sheet/CalculationTable.vue";
import { attackBonusColumnsOf, attackBonusTitle } from "./ability-columns";
import "./combat.css";
import { attackKinds } from "./terms";
import type { Totals } from "./totals";

/** 攻撃の距離と対象とランクの修正の表 */
const { totals } = defineProps<{ totals: Totals }>();
const columns = computed(() => attackBonusColumnsOf(totals));
</script>

<template>
  <CalculationTable
    class="attack-bonuses"
    :names="attackKinds"
    :columns
    :groups="[{ title: attackBonusTitle, span: columns.length }]"
  >
    <template #head="{ item }">
      <span :class="['attack-kind', item]">{{ item }}</span>
    </template>
  </CalculationTable>
</template>

<style scoped>
.attack-bonuses {
  --cell-space: 0.5rem;
}

.attack-kind {
  padding: 0.1em 0.4em;
  border-radius: var(--radius);
}
</style>
