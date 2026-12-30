<script setup lang="ts">
import type { GameInfo } from "../common/game-info";
import { pageTitle } from "../common/page-title";
import SiteHeader from "./SiteHeader.vue";

/**
 * ヘッダーと、読みやすい幅の本文を縦に並べる画面。title はヘッダーとブラウザのタブに出す題名。
 * game は今の画面が属するゲーム、returnTo はゲームに属さない画面から戻る先のゲーム
 */
const { title } = defineProps<{
  title: string;
  game?: Pick<GameInfo, "game" | "gameName">;
  returnTo?: Pick<GameInfo, "game">;
}>();
document.title = pageTitle(title);
</script>

<template>
  <div>
    <SiteHeader :game :return-to>
      <template #here>
        <h1 class="place crumb">{{ title }}</h1>
      </template>
    </SiteHeader>
    <main class="boxes"><slot></slot></main>
  </div>
</template>

<style scoped>
h1 {
  margin: 0;
}

/* 読む時に目が左右に大きく動かない幅で止める */
main {
  max-width: 40rem;
  margin: 0 auto;
  padding: 3dvh 2vw;
}
</style>
