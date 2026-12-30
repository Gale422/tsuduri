import { expect, it } from "vitest";
import { openPage } from "./page";

it.each([
  { displayName: "", name: "", epithet: "", speaker: "（名称未入力）" },
  { displayName: "", name: "", epithet: "夜", speaker: "夜" },
  { displayName: "", name: "名", epithet: "夜", speaker: "名" },
  { displayName: "コマ", name: "名", epithet: "夜", speaker: "コマ" },
])(
  "表示名「$displayName」と名前「$name」と二つ名「$epithet」の見え方は「$speaker」",
  async ({ displayName, name, epithet, speaker }) => {
    const { texts, write } = openPage();
    await write("表示名", displayName);
    await write("キャラクター名", name);
    await write("二つ名", epithet);
    expect(texts(".previews p")).toEqual([`明るい背景${speaker}`, `暗い背景${speaker}`]);
  },
);

it.each([
  { text: "", wrong: "false", color: "rgb(128, 128, 128)" },
  { text: "#336699,abc", wrong: "false", color: "rgb(51, 102, 153)" },
  { text: "abc,#336699", wrong: "true", color: "rgb(128, 128, 128)" },
])("発言者色「$text」の見え方は $color で、誤りの色にするかは $wrong", async ({ text, wrong, color }) => {
  const { field, page, write } = openPage();
  await write("発言者色", text);
  expect(field("発言者色").attributes("aria-invalid")).toBe(wrong);
  expect(page.get<HTMLElement>(".previews b").element.style.color).toBe(color);
});

it("決まったステータスとデフォルト変数とプリセットは書き換えられずにシートの値に従う", async () => {
  const { field, values, write } = openPage();
  const names = ["体のステータス", "速さのステータス", "デフォルト変数", "プリセット"];
  await write("速さ", "4");
  expect(names.map((name) => field(name).element.readOnly)).toEqual([true, true, true, true]);
  expect(names.flatMap(values)).toEqual(["3/3", "4", "//体=3\n//速さ=4", "2D6+4 判定"]);
});

it("「デフォルト変数を使う」でプリセットの値の書き方が切り替わる", async () => {
  const { field, values } = openPage();
  await field("デフォルト変数を使う").setValue(true);
  expect(values("プリセット")).toEqual(["2D6+{速さ} 判定"]);
});

it("チャットパレットのチェックを並べる", () => {
  expect(openPage().texts("#unit-palette label:has([type=checkbox])")).toEqual([
    "全てのデフォルト変数を出力する",
    "デフォルト変数を使う",
    "ルビなどテキスト装飾の構文を取り除く",
  ]);
});

it("ステータスの行を追加して削除できる", async () => {
  const { press, values, write } = openPage();
  const before = values("ステータスのラベル").length;
  await press("ステータスを追加");
  await write("ステータスのラベル", "盾", before);
  const added = values("ステータスのラベル");
  await press("ステータスを削除");
  expect([added.length - before, added.at(-1), values("ステータスのラベル").length]).toEqual([
    1,
    "盾",
    before,
  ]);
});
