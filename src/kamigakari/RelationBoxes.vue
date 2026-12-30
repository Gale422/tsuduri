<script setup lang="ts">
import EditableRows from "../components/EditableRows.vue";
import IconButton from "../components/IconButton.vue";
import { confirmRemoval } from "../components/removal";
import SectionBox from "../components/SectionBox.vue";
import { box } from "./boxes";
import { emptyConnection, emptyEmotion, isFilledEmotion } from "./sheet";
import type { SheetContent } from "./sheet";
import { emotionRows } from "./terms";

/** 感情のセクションとコネクションのセクション */
const sheet = defineModel<SheetContent>("sheet", { required: true });

/** 2 つ目からの感情を空にする。値があれば確認する */
function resetEmotions() {
  const [first, ...rest] = sheet.value.emotions;
  if (!rest.some(isFilledEmotion) || !confirmRemoval()) return;
  sheet.value.emotions = [first!, ...rest.map(emptyEmotion)];
}
</script>

<template>
  <div class="wrap sections">
    <SectionBox v-bind="box('emotions')">
      <template #tools>
        <button type="button" class="plain" @click="resetEmotions">②以降をリセット</button>
      </template>
      <div class="grid-table emotions">
        <div v-for="(emotion, index) in sheet.emotions" :key="index" class="grid-row">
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

    <SectionBox v-bind="box('connections')">
      <div class="grid-table connections">
        <EditableRows v-model="sheet.connections" name="コネクション" :blank="emptyConnection">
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
  </div>
</template>

<style scoped>
.grid-row {
  align-items: center;
}

.emotions {
  --columns: auto minmax(0, 3fr) minmax(0, 2fr);
}

.connections {
  --columns: auto 1fr 1fr 1.4fr auto;
}
</style>
