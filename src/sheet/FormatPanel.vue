<script setup lang="ts">
import { helpUrl } from "../common/address";
import SidePanel from "../components/SidePanel.vue";
import FormatRules from "./FormatRules.vue";

/** テキスト装飾・整形ルールのパネル。game はゲームの略した名前、multilineFields は複数行の書式を使える欄の名前 */
defineProps<{ game: string; multilineFields: readonly string[] }>();
const open = defineModel<boolean>("open", { required: true });
</script>

<template>
  <SidePanel v-model:open="open" title="テキスト装飾・整形ルール">
    <a class="plain" :href="helpUrl(game)" target="_blank">別のウィンドウで開く</a>
    <FormatRules :multiline-fields />
  </SidePanel>
</template>

<style scoped>
.plain {
  margin-bottom: var(--space);
}
</style>
