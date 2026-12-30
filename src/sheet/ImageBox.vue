<script setup lang="ts">
import { shallowRef, useId } from "vue";
import { frameRatio } from "../components/image-frame";
import ImageCropper from "../components/ImageCropper.vue";
import ImageFrame from "../components/ImageFrame.vue";
import SectionBox from "../components/SectionBox.vue";
import { imageLimits } from "./image";

/** キャラクターの画像を付け外しするセクション。値は画像の URL で、画像がなければ空の文字列 */
defineProps<{ id: string; title: string }>();
const image = defineModel<string>({ required: true });

const types = ["image/jpeg", "image/png", "image/gif", "image/webp"];

const inputId = useId();
/** 残す範囲を選んでいるファイル */
const picked = shallowRef<File>();

function refuse() {
  picked.value = undefined;
  alert("付けられるのは JPG・PNG・GIF・WebP の画像です。");
}

function pick({ target }: Event) {
  const input = target as HTMLInputElement;
  const file = input.files?.[0];
  // 続けて同じファイルを選んでも、選んだことが伝わるようにする
  input.value = "";
  if (!file) return;
  if (types.includes(file.type)) picked.value = file;
  else refuse();
}

function attach(url: string) {
  image.value = url;
  picked.value = undefined;
}
</script>

<template>
  <SectionBox :id :title>
    <div class="image">
      <div class="attached">
        <ImageFrame :url="image" alt="付けた画像" />
        <input :id="inputId" type="file" :accept="types.join()" @change="pick" />
      </div>
      <div class="actions">
        <label class="plain" :for="inputId">{{ image ? "別の画像を選ぶ" : "画像を選ぶ" }}</label>
        <button v-if="image" type="button" class="plain" @click="image = ''">画像を外す</button>
        <p class="note full">
          JPG・PNG・GIF・WebP の画像を 1 枚付けられます。選んだ後に残す範囲を決めると、自動で縮めて付けます。
        </p>
      </div>
    </div>
    <ImageCropper
      v-if="picked"
      :file="picked"
      :ratio="frameRatio"
      :limits="imageLimits"
      @crop="attach"
      @cancel="picked = undefined"
      @unreadable="refuse"
    />
  </SectionBox>
</template>

<style scoped>
.image {
  display: flex;
  gap: var(--space);
  align-items: end;
}

.attached {
  position: relative;
  flex: none;
  width: 9rem;

  &:has(:focus-visible) {
    outline: 2px solid var(--main-text);
  }
}

/* 枠を押しても、枠にファイルを落としても選べるように、枠に重ねる */
input {
  position: absolute;
  inset: 0;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.actions {
  display: flex;
  flex-wrap: wrap;
}
</style>
