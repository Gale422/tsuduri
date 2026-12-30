import { mount } from "@vue/test-utils";
import EditPage from "../../../src/kamigakari/EditPage.vue";
import type { OfficialExplorerSet, OfficialRace, OfficialTitle } from "../../../src/kamigakari/official";
import type { EditOpening } from "../../../src/sheet/edit-opening";
import { readVisibility } from "../../../src/sheet/visibility";
import { operationsOn } from "../../editing";
import { officialLatentTraits } from "../latent-traits";

const officialRaces: OfficialRace[] = [
  {
    name: "架空の種族",
    abilities: {
      戦士: { 体力: 11, 敏捷: 12, 知性: 13, 精神: 14, 幸運: 15 },
      汎用: { 体力: 21, 敏捷: 22, 知性: 23, 精神: 24, 幸運: 25 },
      魔法: { 体力: 31, 敏捷: 32, 知性: 33, 精神: 34, 幸運: 35 },
    },
  },
  {
    name: "別の種族",
    abilities: {
      戦士: { 体力: 41, 敏捷: 42, 知性: 43, 精神: 44, 幸運: 45 },
      汎用: { 体力: 51, 敏捷: 52, 知性: 53, 精神: 54, 幸運: 55 },
      魔法: { 体力: 61, 敏捷: 62, 知性: 63, 精神: 64, 幸運: 65 },
    },
  },
];

const officialTitles: OfficialTitle[] = [
  {
    name: "架空の称号",
    modifiers: {
      命中: 0,
      回避: 1,
      発動: 2,
      抵抗: 3,
      看破: 4,
      物D: 5,
      魔D: 6,
      行動値: 7,
      生命力: 8,
    },
  },
  {
    name: "別の称号",
    modifiers: {
      命中: 10,
      回避: 11,
      発動: 12,
      抵抗: 13,
      看破: 14,
      物D: 15,
      魔D: 16,
      行動値: 17,
      生命力: 18,
    },
  },
];

const officialExplorerSets: OfficialExplorerSet[] = [
  "体力型",
  "敏捷型",
  "知性型",
  "精神型",
  "幸運型",
].map((name) => ({
  name,
  items: [
    { name: `${name}の道具`, count: 1, kind: "常備", price: 300, effect: "架空の効果" },
    { name: "架空の薬", count: 5, kind: "消耗", price: 100, effect: "回復" },
  ],
}));

/**
 * opening から始める入力画面を開く。足りないものは保存したシートのものとし、opening がなければ新しいシートを開く
 */
export function openPage(opening?: Partial<EditOpening>) {
  const page = mount(EditPage, {
    attachTo: document.body,
    props: {
      officialRaces,
      officialTitles,
      officialExplorerSets,
      officialLatentTraits,
      playerName: "遊ぶ人",
      id: "zZ9yX8",
      visibility: readVisibility(undefined),
      image: "",
      saved: opening !== undefined,
      ...opening,
    },
  });

  const operations = operationsOn(page);
  const { field, texts } = operations;

  return {
    page,
    ...operations,
    /** 候補のある欄を押して、並んだ候補を返す */
    async candidates(name: string, index = 0) {
      await field(name, index).trigger("click");
      return texts(".suggestions > li");
    },
    /** 候補のある欄を押して、候補の group のサブメニューを開き、並んだ選択肢を返す */
    async choices(name: string, group: string, index = 0) {
      await field(name, index).trigger("click");
      await page.get(`.suggestions > [aria-label="${group}"]`).trigger("click");
      return page.findAll(".submenu > li");
    },
    /** フッターの値を、項目名から引く */
    footer() {
      const [names, values] = [texts("footer dt"), texts("footer dd")];
      return Object.fromEntries(names.map((name, index) => [name, values[index]]));
    },
  };
}

export type Page = ReturnType<typeof openPage>;
