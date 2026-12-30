<script setup lang="ts">
import PlainPage from "../account/PlainPage.vue";
import type { GameInfo } from "../common/game-info";
import SectionFrame from "../components/SectionFrame.vue";
import FormatRules from "./FormatRules.vue";

/** テキスト装飾・整形ルールの画面。multilineFields は複数行の書式を使える欄の名前 */
defineProps<{ game: GameInfo; multilineFields: readonly string[] }>();

const title = "テキスト装飾・整形ルール";
</script>

<template>
  <PlainPage :title :game>
    <SectionFrame id="rules" :title>
      <FormatRules :multiline-fields />
    </SectionFrame>
  </PlainPage>
</template>
