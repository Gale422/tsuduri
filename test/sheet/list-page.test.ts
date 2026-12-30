import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readerOf, rowOf } from "../listing";
import type { SampleListValues } from "../sample-game/game";
import ListPage from "../sample-game/ListPage.vue";
import { headerItems } from "../texts";

const row = rowOf<SampleListValues>;

const opening = [
  row(
    "A00001",
    { name: "Alice", epithet: "二つ名", tags: ["印", "友"], speed: 3 },
    { savedAt: 1_800_000_000 },
  ),
  row(
    "B00002",
    { name: "ボブ", epithet: "", tags: ["友"], speed: 10 },
    { player: "Bob", savedAt: 1_800_000_060 },
  ),
  row("C00003", { name: "秘密", tags: [], speed: 5 }, { player: "Carol", savedAt: 1_800_000_030 }),
];

beforeEach(() => (document.cookie = "logged-in=1"));
afterEach(() => (document.cookie = "logged-in=; Max-Age=0"));

/** search のアドレスの一覧画面を開く */
function open(search = "", from = opening) {
  const page = mount(ListPage, { props: { opening: from, query: new URLSearchParams(search) } });
  return {
    page,
    ...readerOf(page),
    /** 文字が name のリンクのアドレス */
    url: (name: string) => page.findAll("a").find((link) => link.text() === name)?.attributes("href"),
  };
}

describe("行", () => {
  it("シートの値と、閲覧画面とタグの検索へのリンクを出す", () => {
    const { page, texts } = open("name=alice");
    expect(texts("tbody td")).toEqual(["“二つ名” Alice", "遊ぶ人", "3", "印友", "2027-01-15 17:00"]);
    expect(page.get("tbody .sheet").attributes("href")).toBe("/sample/A00001");
    expect(page.findAll(".tags a").map((link) => link.attributes("href"))).toEqual([
      `?tag=${encodeURIComponent("印")}`,
      `?tag=${encodeURIComponent("友")}`,
    ]);
  });

  it.each([
    { title: "名前を伏せた", values: {}, name: "非公開データ" },
    { title: "二つ名だけの", values: { name: "", epithet: "二つ名" }, name: "“二つ名”" },
    { title: "名前が空白だけの", values: { name: "", epithet: "" }, name: "" },
    { title: "文字として正しくないタグがある", values: { name: "名", tags: ["\ud800"] }, name: "名" },
    { title: "一覧に非表示の", values: { name: "名" }, unlisted: true, name: "名一覧に非表示" },
  ])("$title シートの名前のマスは「$name」", ({ values, unlisted, name }) => {
    expect(open("", [row("A00001", values, { unlisted })]).texts("tbody td")[0]).toBe(name);
  });

  it("保存した日時を伏せたシートの更新日時は、空にする", () => {
    expect(open("", [row("A00001", {}, { savedAt: null })]).texts("tbody td").at(-1)).toBe("");
  });

  it.each([
    { player: "字".repeat(25), shown: "字".repeat(25) },
    { player: "字".repeat(26), shown: `${"字".repeat(25)}...` },
  ])("プレイヤー名「$player」は「$shown」と出す", ({ player, shown }) => {
    expect(open("", [row("A00001", {}, { player })]).texts("tbody td")[1]).toBe(shown);
  });
});

describe("検索", () => {
  it.each([
    { search: "", ids: ["B00002", "C00003", "A00001"], summary: [] },
    { search: "mylist=1&name=秘", ids: ["C00003"], summary: ["検索結果：名前に「秘」を含む"] },
    { search: "tag=友", ids: ["B00002", "A00001"], summary: ["検索結果：タグ「友」"] },
    { search: "tag=友人", ids: [], summary: ["検索結果：タグ「友人」"] },
    { search: "name=ALI", ids: ["A00001"], summary: ["検索結果：名前に「ALI」を含む"] },
    { search: "name=二つ", ids: ["A00001"], summary: ["検索結果：名前に「二つ」を含む"] },
    { search: "player=bo", ids: ["B00002"], summary: ["検索結果：PL名に「bo」を含む"] },
    {
      search: "tag=友&speed-min=5&parity=偶数",
      ids: ["B00002"],
      summary: ["検索結果：タグ「友」／速さ5以上／速さが偶数"],
    },
  ])("「$search」に合うのは $ids", ({ search, ids, summary }) => {
    const list = open(search);
    expect(list.ids()).toEqual(ids);
    expect(list.texts("main > p")).toEqual([...summary, `${ids.length} 件`]);
  });

  it("欄には今の条件を出して、空の欄は送らない", async () => {
    const { page } = open("mylist=1&name=甲&parity=偶数");
    const form = page.get<HTMLFormElement>("details form");
    // jsdom は、送る中身を作る時の formdata を起こさない
    const formData = new FormData(form.element);
    await form.trigger("formdata", { formData });
    expect(Object.fromEntries(formData)).toEqual({ mylist: "1", name: "甲", parity: "偶数" });
  });
});

describe("並べ替え", () => {
  it.each([
    { search: "", ids: ["B00002", "C00003", "A00001"], sorted: "更新日時", direction: "descending" },
    { search: "sort=date", ids: ["B00002", "C00003", "A00001"], sorted: "更新日時", direction: "descending" },
    { search: "sort=name", ids: ["A00001", "B00002", "C00003"], sorted: "名前", direction: "ascending" },
    { search: "sort=player", ids: ["B00002", "C00003", "A00001"], sorted: "プレイヤー", direction: "ascending" },
    { search: "sort=speed", ids: ["B00002", "C00003", "A00001"], sorted: "速さ", direction: "descending" },
  ])("「$search」は $sorted の列で並べる", ({ search, ids, sorted, direction }) => {
    const { page, ids: shown } = open(search);
    expect(shown()).toEqual(ids);
    const headings = page.findAll("th").filter((heading) => heading.attributes("aria-sort"));
    expect(headings.map((heading) => [heading.text(), heading.attributes("aria-sort")])).toEqual([
      [sorted, direction],
    ]);
  });

  it.each(["name", "speed"])("sort=%s は、伏せた行を最後に、値が同じ行を新しい順に並べる", (sort) => {
    const same = { name: "名", epithet: "", speed: 0 };
    const rows = [
      row("A00001", {}, { savedAt: 4 }),
      row("B00002", same, { savedAt: 1 }),
      row("C00003", same, { savedAt: 3 }),
      row("D00004", same, { savedAt: 2 }),
      row("E00005", {}, { savedAt: 0 }),
    ];
    const { ids } = open(`sort=${sort}`, rows);
    expect(ids()).toEqual(["C00003", "D00004", "B00002", "A00001", "E00005"]);
  });

  it("並べ替えの見出しは、検索の条件を残して 1 ページ目へ移る", () => {
    const { texts, url } = open("name=a&page=2");
    expect(texts("th a")).toEqual(["名前", "プレイヤー", "速さ", "更新日時"]);
    expect(url("速さ")).toBe("?name=a&sort=speed");
  });
});

describe("ページ", () => {
  const many = (count: number) =>
    Array.from({ length: count }, (_, index) =>
      row(String(index).padStart(6, "0"), { name: "名" }, { savedAt: count - index }),
    );

  it.each([
    { count: 100, search: "", first: "000000", shown: 100, links: "" },
    { count: 101, search: "", first: "000000", shown: 100, links: "1 2" },
    { count: 101, search: "page=2", first: "000100", shown: 1, links: "1 2" },
    { count: 1201, search: "page=7", first: "000600", shown: 100, links: "1 ... 3 4 5 6 7 8 9 10 11 ... 13" },
    { count: 101, search: "page=99", first: "000100", shown: 1, links: "1 2" },
    { count: 101, search: "page=x", first: "000000", shown: 100, links: "1 2" },
  ])("$count 件の「$search」は $first から $shown 件を出す", ({ count, search, first, shown, links }) => {
    const { page, ids } = open(search, many(count));
    expect([ids()[0], ids().length]).toEqual([first, shown]);
    const navs = page.findAll("main nav").map((nav) => nav.findAll("nav > *").map((each) => each.text()).join(" "));
    expect(navs).toEqual(links ? [links, links] : []);
  });

  it("ページのリンクは、検索と並べ替えを残す", () => {
    expect(open("name=名&sort=name", many(101)).url("2")).toBe(
      `?name=${encodeURIComponent("名")}&sort=name&page=2`,
    );
  });
});

describe("ヘッダーとツールバー", () => {
  it.each([
    {
      title: "ログイン中",
      cookie: "logged-in=1",
      menu: [
        "マイリスト /sample/?mylist=1",
        "アカウント /account?game=sample",
        "ログアウト",
        "ダークモード",
        "新規作成 /sample/new",
      ],
      searches: 1,
    },
    {
      title: "ログインしていない時",
      cookie: "logged-in=; Max-Age=0",
      menu: ["ログイン /login?game=sample", "ダークモード", "新規作成 /login?game=sample"],
      searches: 0,
    },
  ])("$title は $menu", ({ cookie, menu, searches }) => {
    document.cookie = cookie;
    const { page } = open();
    const names = ["tsuduri /", "見本のゲーム /sample/", "キャラクター一覧"];
    expect(headerItems(page)).toEqual([...names, ...menu]);
    expect(page.findAll("[name=mylist]")).toHaveLength(searches);
  });

  it("ログアウトの先", () => {
    const { method, action } = open().page.get<HTMLFormElement>("header form").element;
    expect([method, new URL(action).pathname + new URL(action).search]).toEqual([
      "post",
      "/api/logout?game=sample",
    ]);
  });
});

it.each([
  { search: "", heading: "キャラクター一覧", current: [], title: "見本のゲーム - tsuduri" },
  {
    search: "mylist=1",
    heading: "マイリスト",
    current: ["マイリスト"],
    title: "マイリスト - 見本のゲーム - tsuduri",
  },
  {
    search: "mylist=1&name=甲",
    heading: "マイリスト",
    current: [],
    title: "マイリスト 名前に「甲」を含む - 見本のゲーム - tsuduri",
  },
])("「$search」のヘッダーの名前は「$heading」で、押せないボタンは $current で、題名は「$title」", ({ search, heading, current, title }) => {
  history.replaceState(null, "", `/sample/?${search}`);
  const { texts } = open(search);
  expect([texts("header h1"), texts("header a:not([href])")]).toEqual([[heading], current]);
  expect(document.title).toBe(title);
});

it("権利表記を出す", () => {
  expect(open().texts("footer p")).toEqual(["(C)見本"]);
});
