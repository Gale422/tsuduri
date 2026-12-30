<script setup lang="ts">
import LabeledField from "../components/LabeledField.vue";
import { combatRowsOf } from "./combat-rows";
import type { CombatRowData } from "./combat-rows";
import "./combat.css";
import type { SheetContent } from "./sheet";
import { attackKindOf, combatNames } from "./terms";
import type { CombatName } from "./terms";
import type { Totals } from "./totals";

/**
 * 戦闘値と総計を、命中から結界までの項目ごとに計算する表。
 * 行と項目を渡した default の中身を、表の 1 マスに置く
 */
defineProps<{ sheet: SheetContent; totals: Totals }>();
defineSlots<{ default(cell: { row: CombatRowData; item: CombatName }): unknown }>();
</script>

<template>
  <div class="grid-table stacks compact">
    <div
      v-for="row in combatRowsOf(sheet, totals)"
      :key="row.head"
      :class="['grid-row', 'combat-row', row.kind]"
    >
      <div class="head">
        <b>{{ row.head }}</b>
        <span v-if="row.caption" class="caption">{{ row.caption }}</span>
      </div>
      <LabeledField
        v-for="name in combatNames"
        :key="name"
        :label="name"
        :class="['value', attackKindOf[name]]"
      >
        <slot :row :item="name"></slot>
      </LabeledField>
    </div>
    <div class="grid-row headings" aria-hidden="true">
      <span v-for="name in combatNames" :key="name" :class="['caption', attackKindOf[name]]">
        {{ name }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.grid-table {
  --columns: minmax(9em, max-content) repeat(11, minmax(2.7em, 1fr));

  gap: 0 0.25rem;
}

.combat-row {
  align-items: stretch;
  padding: 0.15rem 0.3rem;
  border-bottom: 1px solid var(--line);
}

.head {
  display: flex;
  flex: 1 1 100%;
  flex-wrap: wrap;
  gap: 0 var(--gap);
  align-items: center;
  min-width: 0;
}

/* 折り返しても縦にそろうように、どれも同じ幅にする */
.value {
  flex: 0 1 3.6em;
  justify-content: center;
  padding: 1px;
  border-radius: var(--radius);
  text-align: center;
}

/* 武器の種別と値を並べて、入らない時は値を次の行に送る */
.value :deep(.calculated) {
  display: flex;
  flex-wrap: wrap;
  column-gap: 0.2em;
  align-items: baseline;
  justify-content: center;
}

.value :deep(small) {
  font-size: 0.7rem;
  font-weight: normal;
}

.total .value {
  font-size: 1.1rem;
}

.caption {
  font-size: 0.75rem;
}

.headings .caption {
  border-radius: var(--radius);
  font-weight: bold;
  text-align: center;
}
</style>
