<script setup lang="ts" generic="Content extends CommonContent">
import { ref, useTemplateRef } from "vue";
import type { Field } from "../common/reader";
import ActionForm from "../components/ActionForm.vue";
import LabeledInput from "../components/LabeledInput.vue";
import { vModal } from "../components/modal";
import type { CommonContent } from "./content";
import { contentAtUrl, contentInJson } from "./content-source";
import type { LoadedContent } from "./content-source";

/**
 * URL かファイルかクリップボードから、game のシートの中身を readContent で読む窓。加わると開く。
 * 読めると load で渡す。やめると cancel を起こす
 */
const { game, readContent } = defineProps<{ game: string; readContent: Field<Content> }>();
const emit = defineEmits<{ load: [loaded: LoadedContent<Content>]; cancel: [] }>();

const url = ref("");
const openUrl = async () => emit("load", await contentAtUrl(url.value, game, readContent));

const openJson = (json: string, from: string) =>
  emit("load", contentInJson(json, game, readContent, from));

const file = useTemplateRef("file");
const openFile = async () => openJson(await file.value!.files![0]!.text(), "JSON のファイルから");

async function openClipboard() {
  const text = await navigator.clipboard.readText().catch(() => {
    throw new Error("クリップボードを読み取れませんでした。");
  });
  if (URL.canParse(text)) emit("load", await contentAtUrl(text, game, readContent));
  else openJson(text, "クリップボードから");
}
</script>

<template>
  <dialog v-modal aria-label="別のデータを開く" @close="emit('cancel')">
    <p>
      別のデータを、このシートの上に開いて編集します。今書いてある中身は入れ替わり、保存していない変更は消えます。
    </p>
    <p class="note">※キャラクター画像と閲覧可否設定は、今のまま変わりません</p>
    <section>
      <h3>URL から</h3>
      <ActionForm button="開く" :action="openUrl">
        <LabeledInput v-model="url" label="このサイトのシートの URL" type="url" required />
      </ActionForm>
    </section>
    <section>
      <h3>JSON のファイルから</h3>
      <ActionForm button="開く" :action="openFile">
        <input
          ref="file"
          type="file"
          accept=".json,.txt"
          required
          aria-label="出力の JSON のファイル"
        />
      </ActionForm>
    </section>
    <section>
      <h3>クリップボードから</h3>
      <ActionForm button="開く" :action="openClipboard">
        コピーした URL か JSON を読み取ります。
      </ActionForm>
    </section>
    <button type="button" class="plain cancel" @click="emit('cancel')">キャンセル</button>
  </dialog>
</template>

<style scoped>
dialog {
  width: 34rem;
}

p {
  margin: 0;
}

section {
  margin: var(--space) 0;
  padding-top: var(--space);
  border-top: 1px solid var(--line);
}

h3 {
  margin: 0 0 var(--gap);
  color: var(--main-text);
  font: bold 1rem/1.4 var(--serif);
}

input[type="file"] {
  height: auto;
  padding: 0;
  border: 0;
  background: none;
}

.cancel {
  display: flex;
  margin-left: auto;
}
</style>
