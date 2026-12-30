<script setup lang="ts">
import SectionFrame from "../../components/SectionFrame.vue";
import CalculationTable from "../../sheet/CalculationTable.vue";
import SheetValue from "../../sheet/SheetValue.vue";
import "../abilities.css";
import {
  abilityColumnsOf,
  abilityGroups,
  derivedColumnsOf,
  moveColumnsOf,
} from "../ability-columns";
import AttackBonusTable from "../AttackBonusTable.vue";
import { box } from "../boxes";
import CombatTable from "../CombatTable.vue";
import type { SheetContent } from "../sheet";
import { abilityNames, basicLifeMultiplier, derivedNames, moveNames } from "../terms";
import type { Totals } from "../totals";

/** 能力値と戦闘値と移動のセクション */
defineProps<{ sheet: SheetContent; totals: Totals }>();
</script>

<template>
  <SectionFrame v-bind="box('abilities')">
    <div class="wrap ability-tables">
      <div class="abilities">
        <CalculationTable
          :names="abilityNames"
          :columns="abilityColumnsOf(sheet, totals)"
          :groups="abilityGroups"
        />
      </div>
      <div class="derived">
        <CalculationTable :names="derivedNames" :columns="derivedColumnsOf(sheet, totals)" />
        <p v-if="sheet.lifeMultiplier.changed">
          生命力の「LV×{{ basicLifeMultiplier }}」の倍率を変更：LV×{{ totals.lifeMultiplier }}
        </p>
        <p>霊力の上限 <SheetValue class="calculated">{{ sheet.spiritLimit }}</SheetValue> 個</p>
      </div>
      <div class="moves">
        <CalculationTable :names="moveNames" :columns="moveColumnsOf(sheet, totals)" />
        <AttackBonusTable :totals />
      </div>
    </div>

    <h3>戦闘値・総計</h3>
    <CombatTable v-slot="{ row, item }" :sheet :totals>
      <SheetValue v-for="{ weapon, value } in row.cellsOf(item)" :key="weapon" class="calculated">
        <small v-if="weapon">{{ weapon }}</small>
        {{ value }}
      </SheetValue>
    </CombatTable>
  </SectionFrame>
</template>

<style scoped>
/* 狭い列にも主能力値の表が全部入るように、マスを詰める */
.ability-tables {
  --cell-space: 0.1rem;
  --operator: 0.85rem;

  column-gap: var(--space);
}

p {
  margin: var(--gap) 0 0;
  padding-left: 0.2rem;
}
</style>
