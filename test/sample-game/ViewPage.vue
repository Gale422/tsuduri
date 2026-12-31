<script setup lang="ts">
import type { ViewOpening } from "../../src/sheet/api";
import { formattedText } from "../../src/sheet/formatting";
import SheetValue from "../../src/sheet/SheetValue.vue";
import SheetViewer from "../../src/sheet/SheetViewer.vue";
import TextSection from "../../src/sheet/TextSection.vue";
import { sampleGame, sampleOutput } from "./game";
import type { SampleContent } from "./game";

/** 見本のゲームのシートの閲覧画面。「データ・数値のみ秘匿」で見せる欄は、名前とメモ */
defineProps<{ id?: string; opening: ViewOpening<SampleContent> }>();
</script>

<template>
  <SheetViewer
    v-bind="sampleGame"
    :id
    :opening
    :output="sampleOutput"
    :open-fields="['name', 'memo']"
  >
    <p class="speed"><SheetValue>{{ opening.content.speed }}</SheetValue></p>
    <TextSection
      id="memo"
      title="メモ"
      field="memo"
      :text="formattedText(opening.content.memo, sampleGame.rounding)"
    />
  </SheetViewer>
</template>
