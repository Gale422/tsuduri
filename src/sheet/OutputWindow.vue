<script setup lang="ts" generic="Content extends CommonContent">
import { ref } from "vue";
import { outputUrl, sheetUrl } from "../common/address";
import { fileNameOf, saveFile } from "../common/files";
import { send } from "../common/request";
import { zipOf } from "../common/zip";
import PopupWindow from "../components/PopupWindow.vue";
import { ccfoliaText } from "./ccfolia";
import type { CommonContent } from "./content";
import { plainText } from "./formatting";
import { fullNameOf } from "./list";
import type { SheetOutput } from "./output";
import { paletteTextOf } from "./palette";
import { pieceOf } from "./piece";
import { udonariumZipOf } from "./udonarium";
import type { UnitSettings } from "./unit";

/**
 * シートを、ほかの道具で使える形で出力する窓を開くボタン。
 * game はゲームの略した名前、id はシートの ID、search は出力する版を指す、アドレスの「?」からの部分。
 * title は出力する版の題名で、ファイルの名前にする。
 * content と image は、出力する版の中身と、画像の URL。画像がなければ空の文字列。
 * output は出力に要る、ゲームごとの処理。diceBot はダイスボットの ID、initiative は行動順を決めるステータスの名前
 */
const { game, id, search, title, diceBot, initiative, content, image, output } = defineProps<{
  game: string;
  id: string;
  search: string;
  title: string;
  diceBot: string;
  initiative: string;
  content: Content;
  image: string;
  output: SheetOutput<Content>;
}>();

const jsonUrl = outputUrl(game, id, "json", search);
const htmlUrl = outputUrl(game, id, "html", search);
const fileName = fileNameOf(title);
const calculated = output.calculate(content);

/** コマの設定 unit で作ったコマ */
const pieceWith = (unit: UnitSettings) =>
  pieceOf(
    { ...content, unit },
    calculated,
    output.introductionOf(content),
    new URL(sheetUrl(game, id, search), location.href).href,
  );

const contentAt = async (url: string) => (await send(url)).blob();
const udonariumName = fileNameOf(plainText(content.name) || plainText(content.epithet));
const udonariumZip = async () =>
  udonariumZipOf(
    udonariumName,
    pieceWith(content.unit),
    diceBot,
    image ? await contentAt(image) : undefined,
  );
// ココフォリアでは、変数をパレットの外からも名前で呼べるので、使っていない変数も付ける
const ccfolia = ccfoliaText(pieceWith({ ...content.unit, outputsAllVariables: true }), {
  label: initiative,
  value: calculated.statuses[initiative]!,
});

const saveUdonarium = async () =>
  saveFile(`udonarium_data_${udonariumName}.zip`, await udonariumZip());

const saveText = () => saveFile(`${fileName}.txt`, output.textOf(content));

/** クリップボードに入れられなかった文字 */
const uncopied = ref("");

async function copyCcfolia() {
  try {
    await navigator.clipboard.writeText(ccfolia);
  } catch {
    uncopied.value = ccfolia;
    return;
  }
  alert("クリップボードにコピーしました。ココフォリアにペーストすることでデータを取り込めます");
}

const selectAll = ({ target }: Event) => (target as HTMLInputElement | HTMLTextAreaElement).select();

async function saveAll() {
  const [html, json, udonarium] = await Promise.all([
    contentAt(htmlUrl),
    contentAt(jsonUrl),
    udonariumZip(),
  ]);
  const files = {
    [`${fileName}.html`]: html,
    [`${fileName}.json`]: json,
    [`${fileName}_チャットパレット.txt`]: paletteTextOf(content.unit, calculated),
    [`${fileName}_udonarium.zip`]: udonarium,
    [`${fileName}_ccfolia.txt`]: ccfolia,
  };
  saveFile(`${fileName}.zip`, await zipOf(files));
}

/** 名前の書式は書いたまま残して、リンクの文字にも効かせる */
const linkTag = `[${content.name || fullNameOf({ epithet: content.epithet })}#${id}]`;

/** 処理が失敗したら、理由を知らせる */
const alertFailure = (action: () => Promise<void>) =>
  action().catch((error: Error) => alert(`出力できませんでした。${error.message}`));
</script>

<template>
  <PopupWindow label="出力" title="出力">
    <ul>
      <li>
        <button type="button" class="menu-item" @click="alertFailure(saveUdonarium)">
          ユドナリウム用コマデータ<small>(zip形式ファイル)</small>
        </button>
      </li>
      <li>
        <button type="button" class="menu-item" @click="copyCcfolia">
          ココフォリア用コマデータ<small>(クリップボードへコピー)</small>
        </button>
        <label v-if="uncopied">
          クリップボードにコピーできませんでした。次の文字をコピーしてください。
          <textarea readonly class="code" :value="uncopied" @focus="selectAll"></textarea>
        </label>
      </li>
      <li><button type="button" class="menu-item" @click="saveText">テキスト形式</button></li>
      <li>
        <a class="menu-item" :href="jsonUrl" :download="`${fileName}.json`">JSON 形式</a>
      </li>
      <li>
        <a class="menu-item" :href="htmlUrl" :download="`${fileName}.html`">HTML 形式</a>
      </li>
      <li>
        <button type="button" class="menu-item" @click="alertFailure(saveAll)">
          ZIP 形式（上記全部入り）
        </button>
      </li>
    </ul>
    <label>
      シート内リンク用タグ
      <input type="text" readonly :value="linkTag" @focus="selectAll" />
    </label>
  </PopupWindow>
</template>

<style scoped>
ul {
  margin: 0 0 var(--gap);
  padding: 0;
  list-style: none;
}

/* 長い文字を入れても、窓を大きくしない */
textarea {
  max-height: 10em;
}
</style>
