<script setup lang="ts">
import LabeledField from "../components/LabeledField.vue";
import SectionBox from "../components/SectionBox.vue";
import type { CommonContent } from "./content";

/** キャラクターの名前を書き、プレイヤー名を出すセクション */
defineProps<{ id: string; title: string; playerName: string }>();
const names = defineModel<Pick<CommonContent, "epithet" | "name" | "kana">>({ required: true });
</script>

<template>
  <SectionBox :id :title>
    <div class="wrap">
      <LabeledField label="二つ名">
        <input v-model="names.epithet" type="text" aria-label="二つ名" />
      </LabeledField>
      <LabeledField label="キャラクター名" class="wide">
        <input v-model="names.name" type="text" class="name" aria-label="キャラクター名" />
      </LabeledField>
      <LabeledField label="ふりがな">
        <input v-model="names.kana" type="text" aria-label="ふりがな" />
      </LabeledField>
      <LabeledField label="プレイヤー名">
        <span class="player">{{ playerName }}</span>
      </LabeledField>
    </div>
  </SectionBox>
</template>

<style scoped>
.wrap {
  --basis: 13em;
}

.wide {
  flex-grow: 1.6;
}

input {
  height: 2.4rem;
}

.name {
  font-family: var(--serif);
  font-size: 1.25rem;
  font-weight: bold;
}

.player {
  overflow: hidden;
  line-height: 2.4rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
