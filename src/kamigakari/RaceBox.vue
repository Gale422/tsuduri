<script setup lang="ts">
import LabeledField from "../components/LabeledField.vue";
import SectionBox from "../components/SectionBox.vue";
import SuggestedText from "../components/SuggestedText.vue";
import { box } from "./boxes";
import type { SheetRace } from "./sheet";
import { abilityTypes, creatureKinds } from "./terms";
import type { ProfileName } from "./terms";

/** 種族のセクション */
defineProps<{ raceNames: readonly string[] }>();
const race = defineModel<SheetRace>("race", { required: true });
const profile = defineModel<Record<ProfileName, string>>("profile", { required: true });

const features = ["種族特典", "表の職業"] as const;
</script>

<template>
  <SectionBox v-bind="box('race')">
    <div class="wrap">
      <LabeledField label="種族">
        <SuggestedText v-model="race.name" label="種族" :suggestions="raceNames" />
      </LabeledField>
      <LabeledField label="種別" class="kind">
        <SuggestedText v-model="profile.種別" label="種別" :suggestions="creatureKinds" />
      </LabeledField>
      <LabeledField label="能力値タイプ" class="types">
        <div role="radiogroup" aria-label="能力値タイプ">
          <label v-for="type in abilityTypes" :key="type" class="chip">
            <input v-model="race.abilityType" type="radio" name="ability-type" :value="type" />
            {{ type }}
          </label>
        </div>
      </LabeledField>
      <LabeledField v-for="name in features" :key="name" :label="name">
        <input v-model="profile[name]" type="text" :aria-label="name" />
      </LabeledField>
    </div>
  </SectionBox>
</template>

<style scoped>
/* 欄の幅は、書く文字の長さに合わせる */
.wrap {
  --basis: 13em;
  --grow: 0;
}

.kind {
  --basis: 8em;
}

.types {
  flex: none;

  div {
    display: flex;
  }
}

.chip {
  padding: 0 1em;
  border-radius: 0;

  & + & {
    margin-left: -1px;
  }

  &:first-child {
    border-radius: var(--radius) 0 0 var(--radius);
  }

  &:last-child {
    border-radius: 0 var(--radius) var(--radius) 0;
  }
}
</style>
