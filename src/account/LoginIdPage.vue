<script setup lang="ts">
import type { GameInfo } from "../common/game-info";
import SectionFrame from "../components/SectionFrame.vue";
import { loginUrl } from "./login";
import PlainPage from "./PlainPage.vue";

/** ログイン ID を確かめる画面。game は、ログインした後に一覧画面を開くゲーム */
defineProps<{ loginId: string; game?: GameInfo }>();
</script>

<template>
  <PlainPage title="ID の確認" :return-to="game">
    <SectionFrame id="login-id" title="ID の確認">
      <p>
        あなたの ID は <b>{{ loginId }}</b> です。
      </p>
      <a class="plain" :href="loginUrl(game?.game)">ログイン画面へ戻る</a>
    </SectionFrame>
  </PlainPage>
</template>

<style scoped>
b {
  font: bold 1.2rem var(--mono);
}
</style>
