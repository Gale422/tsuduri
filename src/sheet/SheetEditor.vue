<script setup lang="ts" generic="Content extends CommonContent">
import { computed, provide, ref, useTemplateRef, watch, watchEffect } from "vue";
import { saveFile } from "../common/files";
import { pageTitle } from "../common/page-title";
import ActionForm from "../components/ActionForm.vue";
import { provideDockedHeight } from "../components/docked";
import SectionBox from "../components/SectionBox.vue";
import TableOfContents from "../components/TableOfContents.vue";
import { copyUrl, editUrl, listUrl, sheetUrl } from "../common/address";
import type { CommonContent } from "./content";
import type { ContentSource, LoadedContent } from "./content-source";
import DesignPanel from "./DesignPanel.vue";
import FormatPanel from "./FormatPanel.vue";
import HeaderBar from "./HeaderBar.vue";
import LoadWindow from "./LoadWindow.vue";
import { disclosureKey } from "./mask";
import { sheetJsonOf } from "./output";
import type { SheetOutput } from "./output";
import { usePageDesign } from "./page-design";
import { useSaving } from "./saving";
import { deleteSheet, openSavedSheet } from "./storage";
import UnitTab from "./UnitTab.vue";
import { titleNameOf } from "./view-title";
import { listings, secrecies } from "./visibility";
import type { Visibility } from "./visibility";

/**
 * シートの入力画面の外枠。game はゲームの略した名前、id はシートの ID。
 * output は出力に要る、ゲームごとの処理。
 * visibility は編集を始める時の閲覧可否設定。saved は、一度でも保存したシートか。
 * image は画像の URL で、画像がなければ空の文字列。
 * source は、最新の版でない中身から編集を始める時の、その出どころ。
 * titles はキャラクターデータのタブのセクションの ID から見出しを引く。
 * multilineFields は複数行の書式を使える欄の名前。
 * default はキャラクターデータのタブに、footer は画面の下に置く。
 * default に渡す applyLatest は、欄 1 つを最新の版の値に替える処理で、最新の版でない中身を編集している間だけある
 */
const { game, output, playerName, id, visibility, saved, source } = defineProps<{
  game: string;
  gameName: string;
  output: SheetOutput<Content>;
  playerName: string;
  id: string;
  visibility: Visibility;
  saved: boolean;
  source?: ContentSource;
  titles: Readonly<Record<string, string>>;
  multilineFields: readonly string[];
}>();
const sheet = defineModel<Content>("sheet", { required: true });
const image = defineModel<string>("image", { required: true });
defineSlots<{
  default(props: { applyLatest?: (field: keyof Content) => Promise<void> }): unknown;
  footer(): unknown;
}>();

/** 編集する人には、どの値も伏せない */
provide(disclosureKey, () => true);

const calculated = computed(() => output.calculate(sheet.value));

const editedVisibility = ref(visibility);
const contentSource = ref(source);

/** 編集中の中身の出どころを替える。アドレスは、過去の版の指定のないものにする */
function changeSource(next?: ContentSource) {
  contentSource.value = next;
  history.replaceState(null, "", editUrl(game, id));
}

const { state, isSaved, save, discard } = useSaving(
  game,
  id,
  saved,
  () => ({ content: sheet.value, visibility: editedVisibility.value, image: image.value }),
  changeSource,
);

const tabs = ["キャラクターデータ", "ユニット(コマ)設定"] as const;
const tab = ref<string>(tabs[0]);
const scroller = useTemplateRef("scroller");
const dockedHeight = provideDockedHeight();
watch(tab, () => scroller.value?.scrollTo(0, 0));

const isLoading = ref(false);
/** 編集する中身を入れ替えた回数。入れ替えるたびに、欄の開き方なども初めに戻す */
const replaced = ref(0);

/** 編集する中身を、読み込んだものに入れ替える */
function replaceContent({ content, source }: LoadedContent<Content>) {
  sheet.value = content;
  changeSource(source);
  replaced.value++;
  isLoading.value = false;
  tab.value = tabs[0];
  scroller.value?.scrollTo(0, 0);
}

async function applyLatest(field: keyof Content) {
  const { content } = await openSavedSheet<Content>(game, id, "");
  sheet.value[field] = content[field];
}

/** シートを削除して、一覧画面へ進む */
async function remove() {
  await deleteSheet(game, id);
  discard();
  location.assign(listUrl(game));
}

usePageDesign(() => sheet.value.design);

/** 右に開いているパネル。なければ空の文字列 */
const panel = ref<"" | "design" | "format">("");

watchEffect(() => {
  document.title = pageTitle(isSaved.value ? `編集：${titleNameOf(sheet.value)}` : "新規作成");
});

/** 開いている版を写したシートの入力画面を、新しい窓で開く */
const duplicate = () => void window.open(copyUrl(game, id, location.search));

/** 編集中のシートの出力の JSON を、ファイルとしてダウンロードする */
function download() {
  const json = sheetJsonOf(output, {
    game,
    playerName,
    visibility: editedVisibility.value,
    content: sheet.value,
  });
  saveFile("data.json", JSON.stringify(json));
}
</script>

<template>
  <div class="editor">
    <HeaderBar
      v-model:tab="tab"
      :game
      :game-name
      :name="sheet.name"
      :kana="sheet.kana"
      :epithet="sheet.epithet"
      :tabs
      :view-url="isSaved ? sheetUrl(game, id) : undefined"
      :state
      @save="save"
      @design="panel = panel === 'design' ? '' : 'design'"
      @format="panel = panel === 'format' ? '' : 'format'"
      @load="isLoading = true"
      @download="download"
      @duplicate="duplicate"
    />

    <div class="body">
      <div ref="scroller" class="scroller" :style="{ '--docked': `${dockedHeight}px` }">
        <div :key="replaced" class="layout">
          <TableOfContents v-show="tab === tabs[0]" class="contents" :titles :scroller />
          <main class="boxes">
            <p v-if="contentSource" class="banner">
              <template v-for="({ text, url }, index) in contentSource" :key="index">
                <a v-if="url" :href="url" target="_blank">{{ text }}</a>
                <template v-else>{{ text }}</template>
              </template>
            </p>
            <div v-show="tab === tabs[0]" role="tabpanel" :aria-label="tabs[0]" class="boxes">
              <div class="wrap settings">
                <label>
                  <span>閲覧可否設定</span>
                  <select v-model="editedVisibility.secrecy">
                    <option v-for="{ value, label } in secrecies" :key="value" :value>
                      {{ label }}
                    </option>
                  </select>
                  <select v-model="editedVisibility.listing" aria-label="一覧への表示">
                    <option v-for="{ value, label } in listings" :key="value" :value>
                      {{ label }}
                    </option>
                  </select>
                </label>
                <label class="tags">
                  <span>タグ</span>
                  <input v-model="sheet.tags" type="text" placeholder="スペース区切りで入力" />
                </label>
                <p class="note full">
                  ※「一覧に非表示」でもタグ検索結果・マイリストには表示されます
                </p>
              </div>
              <slot :apply-latest="isSaved && contentSource ? applyLatest : undefined"></slot>
            </div>
            <div v-show="tab === tabs[1]" role="tabpanel" :aria-label="tabs[1]" class="boxes">
              <UnitTab
                v-model="sheet.unit"
                :character-name="sheet.name || sheet.epithet"
                :calculated
              />
              <SectionBox v-if="isSaved" id="deletion" title="シート削除" :open="false">
                <ActionForm button="シートを削除" :action="remove">
                  <p class="checks">
                    <label v-for="count in 3" :key="count">
                      <input type="checkbox" required /> 確認
                    </label>
                  </p>
                </ActionForm>
              </SectionBox>
            </div>
          </main>
        </div>
      </div>
      <DesignPanel
        v-model:design="sheet.design"
        :open="panel === 'design'"
        @update:open="panel = ''"
      />
      <FormatPanel
        :open="panel === 'format'"
        :game
        :multiline-fields
        @update:open="panel = ''"
      />
      <LoadWindow
        v-if="isLoading"
        :game
        :read-content="output.readContent"
        @load="replaceContent"
        @cancel="isLoading = false"
      />
    </div>

    <slot name="footer"></slot>
  </div>
</template>

<style scoped>
.editor {
  display: flex;
  flex-direction: column;
  height: 100dvh;
}

.body {
  position: relative;
  flex: 1;
  min-height: 0;
}

.scroller {
  height: 100%;
  overflow-y: auto;

  /* 目次と本文を、スクロールバーの幅によらず画面の中央に置く */
  scrollbar-gutter: stable both-edges;

  @media (prefers-reduced-motion: no-preference) {
    scroll-behavior: smooth;
  }

  /* 表の欄へ移動した時に、欄が上に残る見出しの行に隠れないようにする */
  &:has(.grid-table :focus) {
    scroll-padding-top: 5rem;
  }

  /* 下の端に残る [data-docked] より前の欄へ移動した時と書いている時に、欄が [data-docked] に隠れないようにする */
  &:has(:focus-within ~ [data-docked]) {
    scroll-padding-bottom: calc(var(--docked) + var(--gap));
  }
}

.layout {
  display: flex;
  gap: var(--between);
  width: var(--layout);
  max-width: 100%;
  margin: 0 auto;
  padding: 2dvh 0 6dvh;
}

.contents {
  position: sticky;
  top: 2dvh;
  flex: none;
  align-self: start;
  width: var(--contents);

  /* 目次と本文を並べると本文の表が狭くなる画面では、目次を出さない */
  @media (width < 75em) {
    display: none;
  }
}

.boxes {
  flex: 1;
  gap: 1.75rem;
}

.settings {
  gap: var(--gap) var(--space);

  label {
    display: flex;
    flex: none;
    gap: 0.6em;
    align-items: center;
    max-width: 100%;
    white-space: nowrap;
  }

  .tags {
    flex: 1 1 16em;
  }

  .note {
    margin: 0;
  }
}

.checks {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space);
  margin: 0;
}
</style>
