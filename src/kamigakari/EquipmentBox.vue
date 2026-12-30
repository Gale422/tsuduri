<script setup lang="ts">
import EditableRows from "../components/EditableRows.vue";
import IconButton from "../components/IconButton.vue";
import SectionBox from "../components/SectionBox.vue";
import AccessoryCard from "./AccessoryCard.vue";
import ArmorCard from "./ArmorCard.vue";
import { box } from "./boxes";
import HandItemCard from "./HandItemCard.vue";
import { emptyAccessory, emptyArmor, emptyHandItem } from "./sheet";
import type { SheetContent } from "./sheet";
import type { Totals } from "./totals";

/** 装備品のセクション */
defineProps<{ totals: Totals }>();
const sheet = defineModel<SheetContent>("sheet", { required: true });
</script>

<template>
  <SectionBox v-bind="box('equipment')">
    <h3>武器・盾</h3>
    <label class="several">
      <input v-model="sheet.equipsMultipleWeapons" type="checkbox" />
      <span>武器を2つ以上装備できるタレント（《両手利き》など）を取得済み</span>
    </label>
    <div class="items">
      <EditableRows v-model="sheet.handItems" name="武器・盾" :blank="emptyHandItem">
        <template #default="{ item, index, row, handle, copy, remove }">
          <HandItemCard
            :model-value="item"
            :attack="totals.attacks[index]"
            :dice="totals.dice"
            v-bind="row"
          >
            <template #start><IconButton v-bind="handle" /></template>
            <template #end><IconButton v-bind="copy" /><IconButton v-bind="remove" /></template>
          </HandItemCard>
        </template>
      </EditableRows>
    </div>

    <h3>鎧</h3>
    <div class="items">
      <EditableRows v-model="sheet.armors" name="鎧" :blank="emptyArmor">
        <template #default="{ item, row, handle, copy, remove }">
          <ArmorCard :model-value="item" v-bind="row">
            <template #start><IconButton v-bind="handle" /></template>
            <template #end><IconButton v-bind="copy" /><IconButton v-bind="remove" /></template>
          </ArmorCard>
        </template>
      </EditableRows>
    </div>

    <h3>装飾</h3>
    <div class="items">
      <EditableRows v-model="sheet.accessories" name="装飾" :blank="emptyAccessory">
        <template #default="{ item, row, handle, copy, remove }">
          <AccessoryCard :model-value="item" v-bind="row">
            <template #start><IconButton v-bind="handle" /></template>
            <template #end><IconButton v-bind="copy" /><IconButton v-bind="remove" /></template>
          </AccessoryCard>
        </template>
      </EditableRows>
    </div>
  </SectionBox>
</template>

<style scoped>
.several {
  display: flex;
  gap: 0.6em;
  align-items: center;
  width: fit-content;
  margin-bottom: var(--gap);

  input {
    margin: 0;
  }
}

.items {
  display: grid;
  gap: var(--gap);
}
</style>
