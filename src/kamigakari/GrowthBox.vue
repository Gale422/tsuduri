<script setup lang="ts">
import { computed } from "vue";
import SectionBox from "../components/SectionBox.vue";
import { box } from "./boxes";
import { requestLevel } from "./level-request";
import LevelField from "./LevelField.vue";
import type { SheetContent } from "./sheet";
import { abilityNames, growthLimit } from "./terms";
import type { Totals } from "./totals";

/** レベルアップのセクション */
const { totals } = defineProps<{ totals: Totals }>();
const sheet = defineModel<SheetContent>("sheet", { required: true });

/** 世界干渉LV 2 以降の記録を、LV の大きい順に並べる */
const rows = computed(() =>
  sheet.value.growths.map((names, index) => ({ level: index + 2, names })).toReversed(),
);
</script>

<template>
  <SectionBox v-bind="box('growth')">
    <div class="level">
      <b>世界干渉LV</b>
      <button
        type="button"
        class="plain"
        aria-label="世界干渉LV を 1 下げる"
        @click="requestLevel(sheet, totals.level - 1)"
      >
        −
      </button>
      <LevelField
        :level="totals.level"
        label="世界干渉LV"
        :request="(level) => requestLevel(sheet, level)"
      />
      <button
        type="button"
        class="plain"
        aria-label="世界干渉LV を 1 上げる"
        @click="requestLevel(sheet, totals.level + 1)"
      >
        ＋
      </button>
      <span v-if="totals.exp.next === undefined" class="caption">
        残りの経験値：{{ totals.exp.rest.toLocaleString() }}
      </span>
      <span v-else class="caption">
        LV{{ totals.level + 1 }} に必要な経験値：{{ totals.exp.next.toLocaleString() }}（残り
        {{ totals.exp.rest.toLocaleString() }}）
      </span>
    </div>

    <table class="sheet-table">
      <thead>
        <tr>
          <th class="caption">LV</th>
          <th v-for="name in abilityNames" :key="name" class="caption">{{ name }}</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="{ level, names } in rows" :key="level">
          <th>{{ level }}</th>
          <td v-for="name in abilityNames" :key="name">
            <label class="cell-check">
              <input
                v-model="sheet.growths[level - 2]"
                type="checkbox"
                :value="name"
                :disabled="names.length >= growthLimit && !names.includes(name)"
                :aria-label="`LV${level}の${name}`"
              />
            </label>
          </td>
          <td class="caption">
            <template v-if="names.length < growthLimit">
              あと {{ growthLimit - names.length }} つ選択できます
            </template>
          </td>
        </tr>
        <tr>
          <th>1</th>
          <td v-for="name in abilityNames" :key="name" class="calculated">
            {{ sheet.creationBonus === name ? "＋1" : "" }}
          </td>
          <td class="caption">作成時</td>
        </tr>
      </tbody>
    </table>
  </SectionBox>
</template>

<style scoped>
.level {
  display: flex;
  flex-wrap: wrap;
  align-items: center;

  input,
  .plain {
    height: 2.25rem;
    font-size: 1.2rem;
  }

  input {
    width: 3.4em;
    font-weight: bold;
  }
}

table {
  max-width: 50em;
}

tbody th {
  font-weight: bold;
}

/* 文が出ない行だけの時も、列の幅を変えない */
td:last-child {
  width: 12em;
}
</style>
