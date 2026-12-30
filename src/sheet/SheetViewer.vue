<script setup lang="ts" generic="Content extends CommonContent">
import { provide } from "vue";
import SiteHeader from "../account/SiteHeader.vue";
import { japanTime } from "../common/date";
import type { GameInfo } from "../common/game-info";
import { searchWith } from "../common/query";
import PageFooter from "../components/PageFooter.vue";
import PopupWindow from "../components/PopupWindow.vue";
import { editUrl, listUrl } from "../common/address";
import type { ViewOpening } from "./api";
import type { CommonContent } from "./content";
import { disclosureKey } from "./mask";
import type { SheetOutput } from "./output";
import OutputWindow from "./OutputWindow.vue";
import { usePageDesign } from "./page-design";
import { paletteTextOf } from "./palette";
import PastVersions from "./PastVersions.vue";
import SheetValue from "./SheetValue.vue";
import { tagSearch, tagsIn } from "./tags";
import { versionSearch } from "./versions";
import { viewTitleOf } from "./view-title";
import { isDisclosed, isFullyDisclosed, isRestricted } from "./visibility";

/**
 * シートの閲覧画面の外枠。中の SheetValue と TextSection は、見る人に見せない値を伏せる。
 * game はゲームの略した名前、rights は権利表記。
 * id はサイトにあるシートの ID で、なければ、サイトにつながる操作を出さない。
 * output は出力に要る、ゲームごとの処理。openFields は「データ・数値のみ秘匿」で見せる欄の名前。
 * ヘッダーの題名を押すと、画面のいちばん上へ戻る
 */
const { game, id, opening, output, openFields } = defineProps<
  GameInfo & {
    id?: string;
    opening: ViewOpening<Content>;
    output: SheetOutput<Content>;
    openFields: readonly string[];
  }
>();

const { content, version, secrecy, isAuthor, isPast } = opening;
/** 見ている版を指す、アドレスの「?」からの部分。最新の版なら空の文字列 */
const search = isPast && version ? versionSearch(version.savedAt) : "";
const checkSearch = searchWith(new URLSearchParams(search), { "check-view": "1" });
const tags = tagsIn(content.tags);
const title = viewTitleOf(opening);
const scrollToTop = () => scrollTo(0, 0);

usePageDesign(() => content.design);

provide(
  disclosureKey,
  (field = "") => isAuthor || isDisclosed(field, secrecy, openFields),
);
</script>

<template>
  <div>
    <SiteHeader :game="{ game, gameName }" :offline="!id">
      <template #here>
        <button class="place crumb to-top" type="button" @click="scrollToTop">{{ title }}</button>
      </template>
      <template v-if="id && version && !isRestricted(secrecy, isAuthor)" #tools>
        <a v-if="isAuthor" class="plain" :href="editUrl(game, id, search)">
          {{ isPast ? "復元" : "編集" }}
        </a>
        <PopupWindow v-if="!isPast" label="パレット" title="チャットパレット">
          <textarea
            class="code"
            aria-label="チャットパレット"
            :value="paletteTextOf(content.unit, output.calculate(content))"
          ></textarea>
        </PopupWindow>
        <OutputWindow
          :game
          :id
          :search
          :title
          :dice-bot
          :initiative
          :content
          :image="opening.image"
          :output
        />
        <PastVersions :game :id :viewed="version" :is-author />
      </template>
    </SiteHeader>

    <main class="boxes">
      <aside v-if="!isFullyDisclosed(secrecy) && (id || !isAuthor)" class="banner">
        <p>閲覧が制限されているデータです。</p>
        <p v-if="isAuthor">
          あなた以外には一部または全てのデータが伏せられます。（<a :href="checkSearch">⇒確認</a>）
        </p>
      </aside>
      <aside v-if="isPast && version" class="banner">
        <h2 v-if="version.name">{{ version.name }}</h2>
        <p>{{ japanTime(version.savedAt) }} 時点の過去ログ(バックアップ)データです。</p>
      </aside>

      <div class="title">
        <h1>
          <small v-if="content.epithet">“<SheetValue :text="content.epithet" field="epithet" />”</small>
          <ruby v-if="content.name && content.kana">
            <SheetValue :text="content.name" field="name" /><rt
              ><SheetValue :text="content.kana" field="kana"
            /></rt>
          </ruby>
          <SheetValue v-else :text="content.name" field="name" :length="[6, 14]" />
        </h1>
        <div>
          <p v-if="version">
            <time>{{ japanTime(version.savedAt) }}</time>
          </p>
          <p>プレイヤー：{{ opening.playerName }}</p>
        </div>
      </div>
      <nav v-if="tags.length > 0" class="tags" aria-label="タグ">
        <a v-for="tag in tags" :key="tag" :href="listUrl(game, tagSearch(tag))">{{ tag }}</a>
      </nav>
      <slot></slot>
    </main>

    <PageFooter :text="rights" />
  </div>
</template>

<style scoped>
.to-top {
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.code {
  width: 40em;
  max-width: 100%;
  max-height: 60dvh;
}

main {
  --covered: var(--top-bar);

  padding: 0.6rem var(--space);

  .site-header:has(.tools) + & {
    --covered: calc(var(--top-bar) + var(--tool-bar));
  }
}

p,
h1,
h2 {
  margin: 0;
}

aside {
  text-align: center;

  h2 {
    font: bold 1.1rem/1.4 var(--serif);
  }
}

.title {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space);
  align-items: end;
  justify-content: space-between;
  padding-bottom: var(--gap);
  border-bottom: 3px solid var(--main-text);

  div {
    margin-left: auto;
    text-align: right;
  }
}

h1 {
  color: var(--main-text);
  font: bold 2rem/1.3 var(--serif);

  small {
    font-size: 1.1rem;
  }
}

rt {
  font: 0.75rem/1 var(--font);
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--gap);

  a {
    padding: 0.1em 0.7em;
    border-radius: 1em;
    background: var(--tint);
    color: var(--main-text);
    font-size: 0.8rem;
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
