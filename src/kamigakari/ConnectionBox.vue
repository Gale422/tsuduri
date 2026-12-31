<script setup lang="ts">
import EditableRows from "../components/EditableRows.vue";
import IconButton from "../components/IconButton.vue";
import SectionBox from "../components/SectionBox.vue";
import { box } from "./boxes";
import { emptyConnection } from "./sheet";
import type { SheetContent } from "./sheet";

/** コネクションのセクション */
const connections = defineModel<SheetContent["connections"]>({ required: true });
</script>

<template>
  <SectionBox v-bind="box('connections')">
    <div class="grid-table">
      <EditableRows v-model="connections" name="コネクション" :blank="emptyConnection">
        <template #default="{ item, row, handle, remove }">
          <div v-bind="row" class="grid-row">
            <IconButton v-bind="handle" />
            <input v-model="item.name" type="text" aria-label="コネクションの名前" />
            <input v-model="item.relation" type="text" aria-label="コネクションの関係" />
            <input v-model="item.memo" type="text" aria-label="コネクションの備考" />
            <IconButton v-bind="remove" />
          </div>
        </template>
      </EditableRows>
      <div class="grid-row headings" aria-hidden="true">
        <span class="caption">名前</span>
        <span class="caption">関係</span>
        <span class="caption">備考</span>
      </div>
    </div>
  </SectionBox>
</template>

<style scoped>
/* 名前と関係は、狭い画面でも 4 文字が入りきる幅を残す */
.grid-table {
  --columns: auto repeat(2, minmax(5.6em, 1fr)) 2fr auto;
}

.grid-row {
  align-items: center;
}
</style>
