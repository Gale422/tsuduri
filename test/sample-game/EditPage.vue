<script setup lang="ts">
import { ref } from "vue";
import SectionBox from "../../src/components/SectionBox.vue";
import type { EditOpening } from "../../src/sheet/edit-opening";
import ImageBox from "../../src/sheet/ImageBox.vue";
import NameBox from "../../src/sheet/NameBox.vue";
import SheetEditor from "../../src/sheet/SheetEditor.vue";
import TextBox from "../../src/sheet/TextBox.vue";
import { readSample, sampleGame, sampleOutput } from "./game";

/** 見本のゲームのシートの入力画面 */
const { content, image } = defineProps<EditOpening>();

const sheet = ref(readSample(content));
const editedImage = ref(image);
const titles = { name: "名前", image: "画像", data: "データ", memo: "メモ" };
</script>

<template>
  <SheetEditor
    v-model:sheet="sheet"
    v-model:image="editedImage"
    :game="sampleGame.game"
    :game-name="sampleGame.gameName"
    :output="sampleOutput"
    :player-name
    :id
    :visibility
    :saved
    :source
    :titles
    :multiline-fields="[titles.memo]"
  >
    <template #default="{ applyLatest }">
      <NameBox id="name" v-model="sheet" :title="titles.name" :player-name />
      <ImageBox id="image" v-model="editedImage" :title="titles.image" />
      <SectionBox id="data" :title="titles.data">
        <input v-model.lazy.number="sheet.speed" type="text" aria-label="速さ" />
      </SectionBox>
      <TextBox id="memo" v-model="sheet.memo" :title="titles.memo">
        <button v-if="applyLatest" type="button" @click="applyLatest('memo')">最新のメモ</button>
      </TextBox>
    </template>
    <template #footer><footer>速さは {{ sheet.speed }}</footer></template>
  </SheetEditor>
</template>
