import { describe, expect, it, vi } from "vitest";
import { headerItems } from "../../texts";
import { openPage } from "./page";
import type { Page } from "./page";

it.each([
  {
    title: "新しいシート",
    saved: undefined,
    toView: [],
    menu: ["JSONデータを保存", "シートデザインカスタム", "テキスト整形ルール"],
  },
  {
    title: "保存したシート",
    saved: { id: "aB3xY9" },
    toView: ["閲覧画面 /sample/aB3xY9"],
    menu: [
      "別のデータを開く",
      "JSONデータを保存",
      "複製",
      "シートデザインカスタム",
      "テキスト整形ルール",
    ],
  },
])("$title のツールバーは $toView と $menu も出す", ({ saved, toView, menu }) => {
  document.cookie = "logged-in=1";
  const { page, texts } = openPage(saved);
  document.cookie = "logged-in=; Max-Age=0";
  expect(headerItems(page)).toEqual([
    "tsuduri /",
    "見本のゲーム /sample/",
    "（名称未入力）",
    "マイリスト /sample/?mylist=1",
    "アカウント /account?game=sample",
    "ログアウト",
    "ダークモード",
    "キャラクターデータ",
    "ユニット(コマ)設定",
    ...toView,
    "メニュー▾",
    "保存",
  ]);
  expect(texts(".site-header .menu button")).toEqual(menu);
});

it("ヘッダーのタブで、フッターを残して出す中身を替え、いちばん上へ戻る", async () => {
  const { page, press } = openPage();
  const scroll = vi.spyOn(page.get(".scroller").element, "scrollTo");
  const parts = "nav[aria-label='目次'], [role='tabpanel'], footer";
  const shown = () => page.findAll(parts).map((part) => part.isVisible());
  expect(shown()).toEqual([true, true, false, true]);
  await press("ユニット(コマ)設定");
  expect(shown()).toEqual([false, false, true, true]);
  await press("キャラクターデータ");
  expect(shown()).toEqual([true, true, false, true]);
  expect(scroll.mock.calls).toEqual([[0, 0], [0, 0]]);
});

it("どのセクションも、目次に載せて、見出しを押すと折り畳みが切り替わる", async () => {
  const { page, texts } = openPage();
  expect(texts("nav a")).toEqual(["名前", "画像", "データ", "メモ"]);
  const tab = page.get('[role="tabpanel"]');
  const headings = tab.findAll("h2 button");
  const expanded = () => headings.map((heading) => heading.attributes("aria-expanded") === "true");
  const visible = () => tab.findAll("section > .content").map((content) => content.isVisible());
  const before = expanded();
  expect([texts('[role="tabpanel"] h2').slice(0, 4), visible()]).toEqual([texts("nav a"), before]);
  for (const heading of headings) await heading.trigger("click");
  expect(expanded()).toEqual(before.map((open) => !open));
  expect(visible()).toEqual(expanded());
});

describe("右に開くパネル", () => {
  const panels = [
    { button: "シートデザインカスタム", title: "シートデザインカスタム" },
    { button: "テキスト整形ルール", title: "テキスト装飾・整形ルール" },
  ];

  it.each([
    { way: "もう一度ボタンを押す", close: ({ press }: Page, button: string) => press(button) },
    { way: "「閉じる」を押す", close: ({ press }: Page) => press("閉じる") },
    { way: "Esc を押す", close: ({ page }: Page) => page.get("aside").trigger("keydown.esc") },
  ])("$way と閉じる", async ({ close }) => {
    const page = openPage();
    for (const { button, title } of panels) {
      await page.press(button);
      expect(page.texts("aside h2")).toEqual([title]);
      await close(page, button);
      expect(page.texts("aside h2")).toEqual([]);
    }
  });

  it("開いている間に別のパネルを開くと替わる", async () => {
    const { page, press, texts } = openPage();
    for (const { button } of panels) await press(button);
    expect(texts("aside h2")).toEqual(["テキスト装飾・整形ルール"]);
    expect(page.get("aside a").attributes("href")).toBe("/sample/help");
  });
});

it("シートの装飾設定の色をページに当てて、「色をデフォルトに戻す」で戻す", async () => {
  const { page, press } = openPage();
  const colors = () =>
    ["--main-h", "--main-s", "--main-l", "--sub-h", "--sub-s"].map((name) =>
      document.documentElement.style.getPropertyValue(name),
    );
  const standard = ["214", "48%", "30%", "214", "18%"];
  expect(colors()).toEqual(standard);
  await press("シートデザインカスタム");
  for (const [index, range] of page.findAll('aside input[type="range"]').entries()) {
    await range.setValue(index + 1);
  }
  expect(colors()).toEqual(["1", "2%", "3%", "4", "5%"]);
  await press("色をデフォルトに戻す");
  expect(colors()).toEqual(standard);
});

it.each([
  { epithet: "", name: "", kana: "", shown: "（名称未入力）", rubies: [] },
  { epithet: "夜", name: "", kana: "", shown: "“夜”", rubies: [] },
  { epithet: "夜", name: "名", kana: "な", shown: "名な", rubies: ["な"] },
  {
    epithet: "|夜《よる》の**王**",
    name: "",
    kana: "",
    shown: "“夜よるの**王**”",
    rubies: ["よる"],
  },
  {
    epithet: "|夜《よる》の**王**",
    name: "|封神《ほうしん》の*子*",
    kana: "",
    shown: "封神ほうしんの*子*",
    rubies: ["ほうしん"],
  },
])(
  "二つ名「$epithet」と名前「$name」とふりがな「$kana」は、ヘッダーに「$shown」と出してルビは $rubies",
  async ({ epithet, name, kana, shown, rubies }) => {
    const { texts, write } = openPage();
    await write("二つ名", epithet);
    await write("キャラクター名", name);
    await write("ふりがな", kana);
    expect(texts("header p")).toEqual([shown]);
    expect(texts("header rt")).toEqual(rubies);
  },
);
