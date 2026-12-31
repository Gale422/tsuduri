<script setup lang="ts">
import SectionBox from "../components/SectionBox.vue";
import WrappingText from "../components/WrappingText.vue";
import { box } from "./boxes";
import type { SheetContent } from "./sheet";
import { lifePathNames } from "./terms";

/** ライフパスのセクション */
const lifePath = defineModel<SheetContent["lifePath"]>({ required: true });
</script>

<template>
  <SectionBox v-bind="box('life-path')">
    <table class="sheet-table">
      <thead>
        <tr>
          <th></th>
          <th class="caption">名称</th>
          <th class="caption">説明</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="name in lifePathNames" :key="name">
          <th>{{ name }}</th>
          <td>
            <input v-model="lifePath[name].name" type="text" :aria-label="`${name}の名称`" />
          </td>
          <td>
            <WrappingText
              v-model="lifePath[name].description"
              :label="`${name}の説明`"
              :rows="2"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </SectionBox>
</template>

<style scoped>
th {
  text-align: left;
}

/* 1% は、中の文字に合わせて縮めるための値 */
tbody th {
  width: 1%;
  white-space: nowrap;
}

td:nth-child(2) {
  width: 32%;
}
</style>
