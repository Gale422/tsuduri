<script setup lang="ts">
import SiteHeader from "./account/SiteHeader.vue";
import { siteName } from "./common/page-title";
import HankoStamp from "./components/HankoStamp.vue";
import { games, gamesInProgress } from "./games";
import { listUrl } from "./common/address";

/** サイトのトップページ。サイトにあるゲームと作成中のゲームを、1 つずつカードにして並べる */
</script>

<template>
  <div>
    <SiteHeader />
    <main>
      <h1>{{ siteName }}</h1>
      <ul>
        <li v-for="{ game, gameName } in games" :key="game">
          <a :href="listUrl(game)" class="card">{{ gameName }}</a>
        </li>
        <li v-for="name in gamesInProgress" :key="name" class="card in-progress">
          {{ name }}
          <HankoStamp text="作成中" class="stamp" />
        </li>
      </ul>
      <a class="licenses" href="/licenses" target="_blank">ライセンス</a>
    </main>
  </div>
</template>

<style scoped>
main {
  display: grid;
  align-content: center;
  justify-items: center;
  min-height: calc(100dvh - var(--top-bar));
  padding: var(--space);
}

h1 {
  color: var(--main-text);
  font-family: var(--serif);
}

ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
  gap: 1.5rem;
  width: min(100%, 54rem);
  margin: 0;
  padding: 0;
  list-style: none;
}

.card {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 8rem;
  padding: var(--space);
  border: 1px solid var(--field-line);
  border-radius: calc(var(--radius) * 2);
  background: var(--sheet);
  color: var(--main-text);
  font: 1.3rem var(--serif);
  text-decoration: none;

  &:any-link {
    box-shadow: 0 0.15rem 0.5rem rgb(0 0 0 / 12%);

    &:hover {
      border-color: var(--main-text);
      background: var(--tint);
    }
  }

  &:focus-visible {
    outline: 2px solid var(--main-text);
  }
}

.in-progress {
  background: none;
  color: var(--ink-soft);
}

/* カードの右上の角に、名前の上を避けて斜めに押す */
.stamp {
  position: absolute;
  top: 0.55rem;
  right: -0.6rem;
  font-size: 0.95rem;
  rotate: 45deg;
}

.licenses {
  margin-top: 3em;
  color: var(--main-text);
}
</style>
