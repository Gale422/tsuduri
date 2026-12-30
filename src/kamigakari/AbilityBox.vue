<script setup lang="ts">
import { computed } from "vue";
import { moveByColumn } from "../components/column-tab";
import NumberField from "../components/NumberField.vue";
import SectionBox from "../components/SectionBox.vue";
import CalculationTable from "../sheet/CalculationTable.vue";
import "./abilities.css";
import {
  abilityColumnsOf,
  abilityGroups,
  derivedColumnsOf,
  moveColumnsOf,
} from "./ability-columns";
import AttackBonusTable from "./AttackBonusTable.vue";
import { box } from "./boxes";
import CombatTable from "./CombatTable.vue";
import type { SheetContent } from "./sheet";
import { abilityNames, basicLifeMultiplier, derivedNames, moveNames } from "./terms";
import type { DerivedName, MoveName } from "./terms";
import type { Totals } from "./totals";

/** 能力値と戦闘値と移動のセクション。raceLocked の間は種族の列を書き換えられない */
const { totals } = defineProps<{ totals: Totals; raceLocked: boolean }>();
const sheet = defineModel<SheetContent>("sheet", { required: true });

const formulas = computed<Record<DerivedName, string>>(() => ({
  物D: "体力÷2",
  魔D: "知性÷2",
  行動値: "敏捷＋5",
  生命力: `体力＋精神＋LV×${totals.lifeMultiplier}`,
}));

const moveFormulas: Record<MoveName, string> = {
  簡易移動: "",
  戦闘移動: "（行動値＋5）÷3",
  全力移動: "行動値＋5",
};
</script>

<template>
  <SectionBox v-bind="box('abilities')">
    <div class="wrap ability-tables">
      <div class="abilities">
        <CalculationTable
          :names="abilityNames"
          :columns="abilityColumnsOf(sheet, totals)"
          :groups="abilityGroups"
          @keydown="moveByColumn"
        >
          <template #cell="{ item, column: { title, field, valueOf } }">
            <NumberField
              v-if="field"
              v-model="field.values[item]"
              :label="`${item}の${field.label}`"
              :locked="raceLocked && title === '種族'"
            />
            <label v-else-if="title === '作成時'" class="cell-check">
              <input
                v-model="sheet.creationBonus"
                type="radio"
                name="creation-bonus"
                :value="item"
                :aria-label="`${item}の作成時`"
              />
            </label>
            <span v-else class="calculated">{{ valueOf(item) }}</span>
          </template>
        </CalculationTable>
      </div>

      <div class="derived">
        <CalculationTable :names="derivedNames" :columns="derivedColumnsOf(sheet, totals)">
          <template #head="{ item }">
            {{ item }}<small class="caption">{{ formulas[item] }}</small>
          </template>
          <template #cell="{ item, column: { field, valueOf } }">
            <NumberField
              v-if="field"
              v-model="field.values[item]"
              :label="`${item}の${field.label}`"
            />
            <span v-else class="calculated">{{ valueOf(item) }}</span>
          </template>
        </CalculationTable>
        <div class="line">
          <label>
            <input
              v-model="sheet.lifeMultiplier.changed"
              type="checkbox"
              aria-label="生命力のLVの倍率を変更"
            />
            <span>生命力の「LV×{{ basicLifeMultiplier }}」の倍率を変更</span>
          </label>
          <label v-if="sheet.lifeMultiplier.changed">
            <span>LV×</span>
            <NumberField v-model="sheet.lifeMultiplier.value" label="生命力のLVの倍率" />
          </label>
        </div>
        <label class="line">
          <span>霊力の上限</span>
          <NumberField v-model="sheet.spiritLimit" label="霊力の上限" />
          <span>個</span>
        </label>
      </div>

      <div class="moves">
        <CalculationTable :names="moveNames" :columns="moveColumnsOf(sheet, totals)">
          <template #head="{ item }">
            {{ item }}<small class="caption">{{ moveFormulas[item] }}</small>
          </template>
          <template #cell="{ item, column: { field, valueOf } }">
            <NumberField
              v-if="field"
              v-model="field.values[item]"
              :label="`${item}の${field.label}`"
            />
            <span v-else class="calculated">{{ valueOf(item) }}</span>
          </template>
        </CalculationTable>

        <AttackBonusTable :totals />
      </div>
    </div>

    <h3>戦闘値・総計</h3>
    <CombatTable v-slot="{ row, item }" :sheet :totals>
      <NumberField
        v-if="row.extra"
        v-model="row.extra.values[item]"
        :label="`${row.extra.label}の${item}`"
      />
      <template v-else>
        <span v-for="{ weapon, value } in row.cellsOf(item)" :key="weapon" class="calculated">
          <small v-if="weapon">{{ weapon }}</small>
          {{ value }}
        </span>
      </template>
    </CombatTable>
  </SectionBox>
</template>

<style scoped>
/* 項目名の下に出す式 */
small.caption {
  display: block;
  line-height: 1.2;
  white-space: normal;
}

.line,
.line label {
  display: flex;
  flex-wrap: wrap;
  gap: var(--gap) 0.6em;
  align-items: center;
}

/* 左端を、上の表の項目名にそろえる */
.line {
  min-height: var(--control);
  margin-top: var(--gap);
  padding-left: 0.2rem;

  input[type="number"] {
    width: 4em;
  }

  input[type="checkbox"] {
    margin: 0;
  }
}
</style>
