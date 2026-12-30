<script setup lang="ts">
import { computed } from "vue";
import { copyOf } from "../common/rows";
import AmountField from "../components/AmountField.vue";
import LabeledField from "../components/LabeledField.vue";
import SectionBox from "../components/SectionBox.vue";
import { takeOut } from "./belongings";
import { box } from "./boxes";
import { requestCreationLevel } from "./level-request";
import LevelField from "./LevelField.vue";
import type { OfficialExplorerSet } from "./official";
import { changeLevel, creationOf, levelOf } from "./sheet";
import type { SheetContent } from "./sheet";
import { creationMethods } from "./terms";
import type { CreationMethod } from "./terms";

/** 作成レギュレーションのセクション */
const { explorerSets } = defineProps<{ explorerSets: readonly OfficialExplorerSet[] }>();
const sheet = defineModel<SheetContent>("sheet", { required: true });
const open = defineModel<boolean>("open", { required: true });

/** 作成方法を method にして、世界干渉LV が作成時のものより低ければ、作成時のものまで上げる */
function chooseMethod(method: CreationMethod) {
  const { regulation } = sheet.value;
  regulation.method = method;
  changeLevel(sheet.value, Math.max(levelOf(sheet.value), creationOf(regulation).level));
}

/** name の探索者セットのアイテム。ない名前なら空の配列 */
const itemsOf = (name: string) => explorerSets.find((set) => set.name === name)?.items ?? [];

/** 取得した探索者セットのアイテムを回収した後の所持品と、回収するには足りないアイテム */
const returned = computed(() => takeOut(sheet.value.belongings, itemsOf(sheet.value.explorerSet)));

/** 取得した探索者セットのアイテムを回収して、name の探索者セットを取得する */
function chooseExplorerSet(name: string) {
  sheet.value.belongings = [...returned.value.rest, ...copyOf(itemsOf(name))];
  sheet.value.explorerSet = name;
}
</script>

<template>
  <SectionBox v-model:open="open" v-bind="box('regulation')">
    <div class="wrap">
      <LabeledField label="作成方法" class="fixed">
        <div role="radiogroup" aria-label="作成方法" class="choices">
          <label v-for="{ value, label } in creationMethods" :key="value" class="chip">
            <input
              type="radio"
              name="creation-method"
              :value
              :checked="sheet.regulation.method === value"
              @change="chooseMethod(value)"
            />
            {{ label }}
          </label>
        </div>
      </LabeledField>
      <LabeledField v-if="sheet.regulation.method === 'level'" label="作成時の世界干渉LV">
        <LevelField
          :level="sheet.regulation.level"
          label="作成時の世界干渉LV"
          :request="(level) => requestCreationLevel(sheet, level)"
        />
      </LabeledField>
      <LabeledField v-else label="経験値">
        <AmountField v-model="sheet.regulation.exp" label="作成時の経験値" />
      </LabeledField>
      <LabeledField label="所持金">
        <AmountField v-model="sheet.regulation.gold" label="作成時の所持金" />
      </LabeledField>
      <LabeledField label="探索者セット" class="fixed">
        <div role="radiogroup" aria-label="探索者セット" class="choices">
          <label v-for="{ name } in explorerSets" :key="name" class="chip">
            <input
              type="radio"
              name="explorer-set"
              :value="name"
              :checked="sheet.explorerSet === name"
              :disabled="sheet.explorerSet !== name && returned.lacking.length > 0"
              @change="chooseExplorerSet(name)"
            />
            {{ name }}
          </label>
        </div>
      </LabeledField>
      <LabeledField label="備考" class="memo">
        <input
          v-model="sheet.regulation.memo"
          type="text"
          aria-label="作成レギュレーションの備考"
        />
      </LabeledField>
    </div>
    <p v-if="returned.lacking.length > 0" class="note">
      {{ sheet.explorerSet }}のアイテムが所持品に足りないので、別の探索者セットに変更できません（不足：{{
        returned.lacking.map(({ name, count }) => `${name} ${count}`).join("、")
      }}）
    </p>
    <p v-if="sheet.regulation.method === 'level'" class="note">
      作成時の世界干渉LVまで上げるのに必要な経験値は、0として計算します。
    </p>
    <p class="note">
      {{
        sheet.regulation.method === "level" ? "所持金" : "経験値と所持金"
      }}は「セッション履歴」に、探索者セットのアイテムは「所持品」に入ります。
    </p>
  </SectionBox>
</template>

<style scoped>
.fixed {
  --basis: auto;
  --grow: 0;
}

.choices {
  display: flex;
  flex-wrap: wrap;
  gap: var(--gap);
}

.memo {
  --basis: 16em;

  flex-grow: 8;
}
</style>
