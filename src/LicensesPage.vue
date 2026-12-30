<script setup lang="ts">
import PlainPage from "./account/PlainPage.vue";
import type { License } from "./common/license";
import SectionFrame from "./components/SectionFrame.vue";

/** ライセンス画面。サイトが使うライブラリの名前と、著作権の表示とライセンス文を並べる */
defineProps<{ licenses: readonly License[] }>();
</script>

<template>
  <PlainPage title="ライセンス">
    <SectionFrame
      v-for="{ name, version, text } in licenses"
      :id="name"
      :key="name"
      :title="[name, version].join(' ')"
    >
      <pre>{{ text }}</pre>
    </SectionFrame>
  </PlainPage>
</template>

<style scoped>
pre {
  margin: 0;
  font: 0.75rem/1.5 var(--mono);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
