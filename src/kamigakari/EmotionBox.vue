<script setup lang="ts">
import { confirmRemoval } from "../components/removal";
import SectionBox from "../components/SectionBox.vue";
import { box } from "./boxes";
import { emptyEmotion, isFilledEmotion } from "./sheet";
import type { SheetContent } from "./sheet";
import { emotionRows } from "./terms";

/** 感情のセクション */
const emotions = defineModel<SheetContent["emotions"]>({ required: true });

/** 2 つ目からの感情を空にする。値があれば確認する */
function resetEmotions() {
  const [first, ...rest] = emotions.value;
  if (!rest.some(isFilledEmotion) || !confirmRemoval()) return;
  emotions.value = [first!, ...rest.map(emptyEmotion)];
}
</script>

<template>
  <SectionBox v-bind="box('emotions')">
    <template #tools>
      <button type="button" class="plain" @click="resetEmotions">②以降をリセット</button>
    </template>
    <div class="grid-table">
      <div v-for="(emotion, index) in emotions" :key="index" class="grid-row">
        <span>{{ emotionRows[index]!.number }}</span>
        <input
          v-model="emotion.target"
          type="text"
          :aria-label="`感情${index + 1}の相手`"
          :placeholder="emotionRows[index]!.target"
        />
        <input
          v-model="emotion.feeling"
          type="text"
          :aria-label="`感情${index + 1}の感情`"
          :placeholder="emotionRows[index]!.feeling"
        />
      </div>
      <div class="grid-row headings" aria-hidden="true">
        <span class="caption">相手</span>
        <span class="caption">感情</span>
      </div>
    </div>
  </SectionBox>
</template>

<style scoped>
.grid-table {
  --columns: auto minmax(0, 3fr) minmax(0, 2fr);
}

.grid-row {
  align-items: center;
}
</style>
