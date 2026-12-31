<script setup lang="ts">
import { computed, ref } from "vue";
import type { Rounding } from "../common/expression";
import { hasContent } from "./formatting";
import TextSection from "./TextSection.vue";
import { formattedTransactions } from "./transaction-formatting";

/**
 * 収支履歴を出すセクション。出す文字がなければ何も出さず、長ければ初めは決めた高さの中でスクロールする。
 * field は見せるかを決める欄の名前。割り算の端数は rounding で直す
 */
const { text, rounding } = defineProps<{
  id: string;
  title: string;
  field: string;
  text: string;
  rounding: Rounding;
}>();

const formatted = computed(() => formattedTransactions(text, rounding));
const showsAll = ref(false);
</script>

<template>
  <TextSection
    v-if="hasContent(formatted)"
    :id
    :title
    :class="{ limited: !showsAll }"
    :field
    :text="formatted"
  >
    <template #tools>
      <button type="button" class="plain" @click="showsAll = !showsAll">
        {{ showsAll ? `${title}を畳む` : `${title}を展開` }}
      </button>
    </template>
  </TextSection>
</template>

<style scoped>
.limited :deep(.content) {
  max-height: 16em;
  overflow-y: auto;
}
</style>
