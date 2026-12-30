<script setup lang="ts">
import { computed, watch } from "vue";
import EditableRows from "../components/EditableRows.vue";
import IconButton from "../components/IconButton.vue";
import LabeledField from "../components/LabeledField.vue";
import NumberField from "../components/NumberField.vue";
import SectionBox from "../components/SectionBox.vue";
import SuggestedText from "../components/SuggestedText.vue";
import { box } from "./boxes";
import "./combat.css";
import type { OfficialTitle } from "./official";
import { emptyAcquiredTitle } from "./sheet";
import type { AcquiredTitle, SheetMainTitle, SheetTitle } from "./sheet";
import {
  acquiredTitleLimit,
  acquiredTitleName,
  attackKindOf,
  highTalentLevels,
  modifierNames,
} from "./terms";
import TitleRow from "./TitleRow.vue";

/**
 * 称号のセクション。
 * メイン称号の名前が officialTitles のどれかと同じ間は、戦闘修正がその称号の値になる
 */
const { officialTitles } = defineProps<{ officialTitles: readonly OfficialTitle[] }>();
const main = defineModel<SheetMainTitle>("main", { required: true });
const sub = defineModel<SheetTitle>("sub", { required: true });
const acquired = defineModel<AcquiredTitle[]>("acquired", { required: true });

const names = computed(() => officialTitles.map(({ name }) => name));
const official = computed(() => officialTitles.find(({ name }) => name === main.value.name));

watch(official, (source) => Object.assign(main.value.modifiers, source?.modifiers), {
  immediate: true,
});

/** 名前とタイプがどちらも入力済みで、どちらも同じ称号がほかにあるか */
function isDuplicated({ name, type }: SheetTitle) {
  if (name === "" || type === "") return false;
  const titles = [main.value, sub.value, ...acquired.value];
  const same = titles.filter((title) => title.name === name && title.type === type);
  return same.length > 1;
}
</script>

<template>
  <SectionBox v-bind="box('titles')">
    <div class="grid-table titles">
      <TitleRow
        v-model:name="main.name"
        v-model:type="main.type"
        label="メイン称号"
        :suggestions="names"
        :duplicated="isDuplicated(main)"
      />
      <fieldset>
        <legend class="caption">メイン称号の戦闘修正</legend>
        <LabeledField
          v-for="name in modifierNames"
          :key="name"
          :label="name"
          :class="['modifier', attackKindOf[name]]"
        >
          <NumberField
            v-model="main.modifiers[name]"
            :label="name"
            :locked="official !== undefined"
          />
        </LabeledField>
      </fieldset>
      <TitleRow
        v-model:name="sub.name"
        v-model:type="sub.type"
        label="サブ称号"
        :suggestions="names"
        :duplicated="isDuplicated(sub)"
      />
      <EditableRows
        v-model="acquired"
        name="称号"
        :blank="emptyAcquiredTitle"
        :limit="acquiredTitleLimit"
      >
        <template #default="{ item, index, remove }">
          <TitleRow
            v-model:name="item.name"
            v-model:type="item.type"
            :label="acquiredTitleName(index)"
            :suggestions="names"
            :duplicated="isDuplicated(item)"
          >
            <div class="level">
              <span class="caption">取得LV</span>
              <SuggestedText
                v-model="item.level"
                :label="`${acquiredTitleName(index)}を取得した世界干渉LV`"
                :suggestions="highTalentLevels"
              />
            </div>
            <IconButton v-bind="remove" />
          </TitleRow>
        </template>
      </EditableRows>
    </div>
  </SectionBox>
</template>

<style scoped>
.titles {
  --columns: auto minmax(8em, 1fr) auto auto auto;

  & > .grid-row {
    grid-column: 1 / span 5;
  }
}

.titles :deep(.add) {
  grid-column: 2 / span 4;
}

.level {
  display: grid;
  grid-template-columns: auto 5em;
  gap: var(--gap);
  align-items: center;
}

fieldset {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: repeat(auto-fit, minmax(2.9em, 1fr));
  gap: var(--gap);
  min-width: 0;
  margin: 0;
  padding: 0.25rem 0.7rem 0.7rem;
  border: 1px solid var(--line);
  border-radius: calc(var(--radius) * 1.5);
}

/* 幅が足りる時は、メイン称号からの 3 行の右に、1 段に並べた戦闘修正を置く */
@container (width >= 64em) {
  .titles {
    --columns: auto minmax(8em, 1fr) auto auto auto 32em;
  }

  fieldset {
    grid-area: 1 / -2 / span 3;
    align-self: start;
    margin-left: var(--space);
  }
}

legend {
  padding: 0 0.4rem;
}

.modifier {
  align-items: center;
  padding: 0 1px 1px;
  border-radius: var(--radius);
}
</style>
