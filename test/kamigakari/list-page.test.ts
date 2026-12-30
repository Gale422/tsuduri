import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import type { ListValues } from "../../src/kamigakari/list";
import ListPage from "../../src/kamigakari/ListPage.vue";
import { readerOf, rowOf } from "../listing";
import { headerItems } from "../texts";

const row = rowOf<ListValues>;

const opening = [
  row(
    "A00001",
    {
      name: "Alice",
      epithet: "二つ名",
      tags: ["印", "友"],
      年齢: "17歳",
      性別: "♀",
      race: "人狼",
      level: 3,
      exp: 1200,
      titles: ["剣士", "魔法使い"],
      session: "第一話",
    },
    { savedAt: 1_800_000_000 },
  ),
  row("B00002", { name: "ボブ", 性別: "♂", race: "機人", level: 10, exp: 90, titles: ["剣士"] }),
  row("C00003", { name: "秘密", level: 5, exp: 500 }),
];

/** search のアドレスの一覧画面を開く */
function open(search = "", from = opening) {
  const page = mount(ListPage, { props: { opening: from, query: new URLSearchParams(search) } });
  return { page, ...readerOf(page) };
}

it("神我狩の名前と権利表記を出す", () => {
  const { page, texts } = open();
  expect(headerItems(page)).toContain("神我狩 /kamigakari/");
  expect(texts("footer p")).toEqual([
    "(C)力造／N.G.P.／DucQrews／アークライト／新紀元社「武装伝奇RPG 神我狩」",
  ]);
});

it("行に、シートの値を見出しの順に出す", () => {
  const { page, texts } = open("name=alice");
  expect(texts("th").map((heading, index) => [heading, texts("tbody td")[index]])).toEqual([
    ["名前", "“二つ名” Alice"],
    ["プレイヤー", "遊ぶ人"],
    ["種族", "人狼"],
    ["性別", "♀"],
    ["年齢", "17歳"],
    ["世界干渉LV", "3"],
    ["経験値", "1,200"],
    ["称号", "剣士魔法使い"],
    ["タグ", "印友"],
    ["最後に参加したセッション名", "第一話"],
    ["更新日時", "2027-01-15 17:00"],
  ]);
  expect(texts("th a")).toEqual(["名前", "プレイヤー", "世界干渉LV", "経験値", "更新日時"]);
  expect(page.get("tbody .sheet").attributes("href")).toBe("/kamigakari/A00001");
});

it("見る人に伏せた値は空にする", () => {
  const { texts } = open("", [row("A00001", {}, { savedAt: null })]);
  expect(texts("tbody td")).toEqual(["非公開データ", "遊ぶ人", ...Array(9).fill("")]);
});

it.each(["種族（亜種）", "種族［亜種］"])("「%s」の全角の括弧の中は、検索に使って表には出さない", (race) => {
  expect(open("race=亜種", [row("A00001", { race })]).texts("tbody td")[2]).toBe("種族");
});

describe("検索", () => {
  it.each([
    { search: "name=ボ", ids: ["B00002"], summary: "名前に「ボ」を含む" },
    { search: "race=人", ids: ["A00001", "B00002"], summary: "種族「人」" },
    { search: "level-min=5", ids: ["B00002", "C00003"], summary: "世界干渉LV5以上" },
    { search: "level-max=5", ids: ["A00001", "C00003"], summary: "世界干渉LV5以下" },
    { search: "title=剣 魔法", ids: ["A00001"], summary: "称号「剣 魔法」" },
    { search: "gender=♂", ids: ["B00002"], summary: "性別「♂」" },
    {
      search: "race=人&level-min=2&level-max=5",
      ids: ["A00001"],
      summary: "種族「人」／世界干渉LV2以上／世界干渉LV5以下",
    },
  ])("「$search」に合うのは $ids", ({ search, ids, summary }) => {
    const list = open(search);
    expect(list.ids()).toEqual(ids);
    expect(list.texts("main > p")).toEqual([`検索結果：${summary}`, `${ids.length} 件`]);
  });
});

it.each([
  { sort: "level", ids: ["B00002", "C00003", "A00001"], sorted: "世界干渉LV" },
  { sort: "exp", ids: ["A00001", "C00003", "B00002"], sorted: "経験値" },
])("sort=$sort は、$sorted の大きい順に並べる", ({ sort, ids, sorted }) => {
  const list = open(`sort=${sort}`);
  expect(list.ids()).toEqual(ids);
  expect(list.texts("th[aria-sort=descending]")).toEqual([sorted]);
});
