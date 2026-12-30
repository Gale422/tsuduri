<script setup lang="ts">
import SectionFrame from "../../components/SectionFrame.vue";
import AttackSummary from "../AttackSummary.vue";
import { box } from "../boxes";
import { shownAccessoryOf, shownArmorOf, shownHandItemOf } from "../items";
import type { SheetContent } from "../sheet";
import type { Totals } from "../totals";
import ItemView from "./ItemView.vue";

/** 装備品のセクション */
defineProps<{ sheet: SheetContent; totals: Totals }>();
</script>

<template>
  <SectionFrame v-bind="box('equipment')">
    <h3>武器・盾</h3>
    <p v-if="sheet.equipsMultipleWeapons">武器を2つ以上装備できるタレントを取得済み</p>
    <div class="items">
      <span v-if="sheet.handItems.length === 0">なし</span>
      <ItemView
        v-for="(item, index) in sheet.handItems"
        :key="index"
        v-bind="shownHandItemOf(item)"
      >
        <AttackSummary
          v-if="totals.attacks[index]"
          :attack="totals.attacks[index]"
          :dice="totals.dice"
        />
      </ItemView>
    </div>

    <h3>鎧</h3>
    <div class="items">
      <span v-if="sheet.armors.length === 0">なし</span>
      <ItemView
        v-for="(item, index) in sheet.armors"
        :key="index"
        v-bind="shownArmorOf(item)"
      />
    </div>

    <h3>装飾</h3>
    <div class="items">
      <span v-if="sheet.accessories.length === 0">なし</span>
      <ItemView
        v-for="(item, index) in sheet.accessories"
        :key="index"
        v-bind="shownAccessoryOf(item)"
      />
    </div>
  </SectionFrame>
</template>

<style scoped>
p {
  margin: 0 0 var(--gap);
}

.items {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(22em, 100%), 1fr));
  gap: var(--gap);
}
</style>
