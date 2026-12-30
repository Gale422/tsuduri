<script setup lang="ts">
import LabeledField from "../components/LabeledField.vue";
import SectionBox from "../components/SectionBox.vue";
import SuggestedText from "../components/SuggestedText.vue";
import { box } from "./boxes";
import { genders } from "./terms";
import type { ProfileName } from "./terms";

/** プロフィールのセクション */
const profile = defineModel<Record<ProfileName, string>>({ required: true });

const sizes = ["身長", "体重"] as const;
</script>

<template>
  <SectionBox v-bind="box('profile')">
    <div class="wrap">
      <LabeledField label="組織" class="wide">
        <input v-model="profile.組織" type="text" aria-label="組織" />
      </LabeledField>
      <LabeledField label="年齢">
        <input v-model="profile.年齢" type="text" aria-label="年齢" />
      </LabeledField>
      <LabeledField label="性別">
        <SuggestedText v-model="profile.性別" label="性別" :suggestions="genders" />
      </LabeledField>
      <LabeledField v-for="name in sizes" :key="name" :label="name">
        <input v-model="profile[name]" type="text" :aria-label="name" />
      </LabeledField>
    </div>
  </SectionBox>
</template>

<style scoped>
/* 欄の幅は、書く文字の長さに合わせる */
.wrap {
  --basis: 6.5em;
  --grow: 0;
}

.wide {
  --basis: 21em;
}
</style>
