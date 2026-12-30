<script setup lang="ts">
import { inject } from "vue";
import { randomInteger } from "../common/random";
import MarkupView from "../components/MarkupView";
import SectionFrame from "../components/SectionFrame.vue";
import type { FormattedText } from "./formatting";
import "./formatting.css";
import { disclosureKey } from "./mask";
import MaskBand from "./MaskBand.vue";

/**
 * 複数行の文字のセクション。文字に見出しがあれば title の代わりに出す。
 * 見せない文字なら、代わりに値によらない長さの帯を出す。
 * field は見せるかを決める欄の名前。スロットの tools は見出しの右に出す
 */
const { field } = defineProps<{ id: string; title: string; text: FormattedText; field: string }>();
defineSlots<{ tools?(): unknown }>();

const isDisclosed = inject(disclosureKey)!;
const maskLines = randomInteger(4, 8);
</script>

<template>
  <SectionFrame :id :title>
    <template v-if="text.heading" #heading>
      <span class="formatted"><MarkupView :nodes="text.heading" /></span>
    </template>
    <template #tools><slot name="tools"></slot></template>
    <div v-if="isDisclosed(field)" class="formatted"><MarkupView :nodes="text.body" /></div>
    <div v-else role="img" aria-label="非公開">
      <div v-for="line in maskLines" :key="line"><MaskBand :length="[18, 40]" /></div>
    </div>
  </SectionFrame>
</template>
