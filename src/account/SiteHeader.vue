<script setup lang="ts">
import { listUrl } from "../common/address";
import type { GameInfo } from "../common/game-info";
import { siteName } from "../common/page-title";
import DarkModeButton from "../components/DarkModeButton.vue";
import { accountUrl, isLoggedIn, loginUrl, logoutUrl } from "./login";

/**
 * スクロールしても上に残るヘッダー。左にサイトの名前から今の画面までの名前、右にサイト全体の操作を出す。
 * game は今の画面が属するゲームで、サイトの名前の次に名前を出す。
 * returnTo はゲームに属さない画面から戻る先のゲームで、名前は出さない。どちらもなければ、マイリストを出さない。
 * offline は、サイトの外に保存した画面か。サイトにつながる操作を出さない。
 * here は今の画面の名前の所に、tools はヘッダーのすぐ下の、今の画面だけのツールバーに置く
 */
const { game, returnTo, offline } = defineProps<{
  game?: Pick<GameInfo, "game" | "gameName">;
  returnTo?: Pick<GameInfo, "game">;
  offline?: boolean;
}>();

const linkedGame = (game ?? returnTo)?.game;
const loggedIn = !offline && isLoggedIn();
const mylist = linkedGame && { text: "マイリスト", url: listUrl(linkedGame, "?mylist=1") };
const account = { text: "アカウント", url: accountUrl(linkedGame) };
const login = { text: "ログイン", url: loginUrl(linkedGame) };
const links = offline ? [] : loggedIn ? [...(mylist ? [mylist] : []), account] : [login];

/** 今開いている画面へのリンクは、押せなくする */
const here = location.pathname + location.search;
const linkTo = (url: string) =>
  url === here
    ? { role: "link", "aria-disabled": true, "aria-current": "page" as const }
    : { href: url };
</script>

<template>
  <header class="site-header">
    <div class="top-bar">
      <div class="here">
        <a href="/" class="place">{{ siteName }}</a>
        <a v-if="game" :href="listUrl(game.game)" class="place crumb">{{ game.gameName }}</a>
        <slot name="here"></slot>
      </div>
      <div class="actions">
        <a v-for="{ text, url } in links" :key="text" class="plain" v-bind="linkTo(url)">{{
          text
        }}</a>
        <form v-if="loggedIn" method="post" :action="logoutUrl(linkedGame)">
          <button type="submit" class="plain">ログアウト</button>
        </form>
        <DarkModeButton />
      </div>
    </div>
    <div v-if="$slots.tools" class="tools"><slot name="tools"></slot></div>
  </header>
</template>

<style scoped>
.site-header {
  /* 広い画面では右端のボタンを画面の端から離し、縦のスクロールバーがあってもなくても同じ所に置く */
  --right: max(var(--space), 10vw - 2rem - (100vw - 100%));

  position: sticky;
  top: 0;

  /* 本文のどの要素よりも手前に出す */
  z-index: 1;
}

.top-bar {
  flex-wrap: wrap;
  padding-right: var(--right);
}

/* 長い名前は縮めて、右のボタンと同じ行に収める */
.here {
  display: flex;
  flex: 1;
  gap: var(--gap);
  align-items: baseline;
  min-width: min(100%, 16em);
  padding: 0.4rem 0;

  & > a {
    flex: none;
  }
}

.actions {
  display: flex;
  align-items: center;
  margin-left: auto;
}

/* 操作を右側のボタンの下に並べる。左端は入力画面の目次の左端とそろえる */
.tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: end;
  min-height: var(--tool-bar);
  padding: 0 var(--right) 0 max(var(--space), (100vw - var(--layout)) / 2);
  border-bottom: 1px solid var(--line);
  background: var(--sheet);
}
</style>
