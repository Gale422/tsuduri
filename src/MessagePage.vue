<script setup lang="ts">
import SiteHeader from "./account/SiteHeader.vue";
import type { GameInfo } from "./common/game-info";

/** 文とリンクだけの画面。game は今の画面が属するゲーム、returnTo はゲームに属さない画面から戻る先のゲーム */
defineProps<{
  message: string;
  link?: { text: string; url: string };
  game?: GameInfo;
  returnTo?: GameInfo;
}>();
</script>

<template>
  <div>
    <SiteHeader :game :return-to />
    <main>
      <p>{{ message }}</p>
      <a v-if="link" :href="link.url">{{ link.text }}</a>
    </main>
  </div>
</template>

<style scoped>
main {
  display: grid;
  place-content: center;
  justify-items: center;
  min-height: calc(100dvh - var(--top-bar));
}

a {
  color: var(--main-text);
}
</style>
