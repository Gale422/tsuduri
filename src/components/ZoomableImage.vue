<script setup lang="ts">
import { useId } from "vue";
import ImageFrame from "./ImageFrame.vue";

/** 枠に出した画像。押すと画面いっぱいに全体を出し、もう一度押すと戻る。url が空の文字列なら空の枠を出す */
defineProps<{ url: string; alt: string }>();

const wholeId = useId();
</script>

<template>
  <div>
    <ImageFrame v-if="!url" :url :alt />
    <template v-else>
      <button type="button" class="framed" title="押すと全体を大きく出す" :popovertarget="wholeId">
        <ImageFrame :url :alt />
      </button>
      <button
        :id="wholeId"
        type="button"
        class="whole"
        title="押すと閉じる"
        popover
        :popovertarget="wholeId"
        popovertargetaction="hide"
      >
        <img :src="url" :alt />
      </button>
    </template>
  </div>
</template>

<style scoped>
.framed {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
}

.whole {
  width: 100dvw;
  height: 100dvh;
  padding: 2dvh 2vw;
  border: 0;
  background: rgb(0 0 0 / 80%);
  cursor: zoom-out;
}

.whole img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
