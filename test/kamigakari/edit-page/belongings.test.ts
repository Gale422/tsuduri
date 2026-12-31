import { describe, expect, it } from "vitest";
import { newSheet, readSheet } from "../../../src/kamigakari/sheet";
import { readVisibility } from "../../../src/sheet/visibility";
import { openPage } from "./page";

type Page = ReturnType<typeof openPage>;

/** 所持品の行ごとの、価格のほかの欄 */
function rowsOf({ values }: Page) {
  const columns = ["名称", "個数", "種別", "効果"].map((name) => values(`所持品の${name}`));
  return columns[0]!.map((_, index) => columns.map((column) => column[index]).join("｜"));
}

/** 名称が names で、種別が kinds の所持品を書き足す */
async function addBelongings({ press, write }: Page, kinds: Record<string, string>) {
  for (const [index, [name, kind]] of Object.entries(kinds).entries()) {
    await press("所持品を追加");
    await write("所持品の名称", name, index);
    await write("所持品の種別", kind, index);
  }
}

describe("所持品", () => {
  it("新しい行は個数だけが 1", async () => {
    const page = openPage();
    await page.press("所持品を追加");
    expect(rowsOf(page)).toEqual(["｜1｜｜"]);
  });

  it("価格に 1 個の価格を書くことを注記に出す", () => {
    expect(openPage().texts("#belongings .note")).toEqual([
      "価格には1個の価格を書いてください。本で「×5」の価格になっている物は、5で割った額です（例：聖水×5が50Gなら10）。",
    ]);
  });

  it("「種別ごとにまとめる」は、候補、候補にない種別、空の順に並べて、同じ種別の中の順は変えない", async () => {
    const page = openPage();
    await addBelongings(page, {
      無: "",
      飾: "装飾",
      服: "防具",
      本: "思い出",
      真紅の断片: "素材",
      剣: "武器",
      薬二: "消耗",
      札: "借り物",
      薬一: "消耗",
      写真: "思い出",
      寝袋: "常備",
    });
    await page.press("種別ごとにまとめる");
    expect(rowsOf(page)).toEqual([
      "寝袋｜1｜常備｜",
      "薬二｜1｜消耗｜",
      "薬一｜1｜消耗｜",
      "真紅の断片｜1｜素材｜",
      "剣｜1｜武器｜",
      "服｜1｜防具｜",
      "飾｜1｜装飾｜",
      "本｜1｜思い出｜",
      "写真｜1｜思い出｜",
      "札｜1｜借り物｜",
      "無｜1｜｜",
    ]);
  });
});

describe("探索者セット", () => {
  /** name の探索者セットを選んで足される行 */
  const itemRows = (name: string) => [`${name}の道具｜1｜常備｜架空の効果`, "架空の薬｜5｜消耗｜回復"];

  it.each(["体力型", "敏捷型", "知性型", "精神型", "幸運型"])(
    "「%s」を選ぶとアイテムを 1 つ 1 行で所持品の最後に足す",
    async (name) => {
      const page = openPage();
      await addBelongings(page, { 前の品: "" });
      await page.field(name).setValue();
      expect(page.field(name).element.checked).toBe(true);
      expect(rowsOf(page)).toEqual(["前の品｜1｜｜", ...itemRows(name)]);
      expect(page.values("所持品の価格")).toEqual(["", "300", "100"]);
    },
  );

  /** 体力型を取得済みで、所持品の行ごとの名称と個数と種別と効果が rows のシートを開く */
  function openChosen(rows: readonly (readonly [string, number | "", string, string])[]) {
    const belongings = rows.map(([name, count, kind, effect]) => ({ name, count, kind, effect }));
    const content = readSheet({ ...newSheet(), explorerSet: "体力型", belongings });
    return openPage({ id: "aB3xY9", content, visibility: readVisibility(undefined) });
  }
  const tool = ["体力型の道具", 1, "常備", "架空の効果"] as const;
  const medicine = ["架空の薬", 5, "消耗", "回復"] as const;

  it("選んだ型のアイテムを使ってからもう一度押しても、所持品は変わらず別の型も選べない", async () => {
    const page = openPage();
    await page.field("体力型").trigger("click");
    await page.write("所持品の個数", "2", 1);
    await page.field("体力型").trigger("click");
    expect(page.field("体力型").element.checked).toBe(true);
    expect(rowsOf(page)).toEqual([itemRows("体力型")[0], "架空の薬｜2｜消耗｜回復"]);
    expect(page.field("幸運型").element.disabled).toBe(true);
  });

  it.each([
    { title: "足したままの行は消す", rows: [tool, medicine], left: [] },
    {
      title: "買い足した分は残す",
      rows: [["架空の薬", 8, "消耗", "回復"], tool],
      left: ["架空の薬｜3｜消耗｜回復"],
    },
    {
      title: "2 行に分けた分は上の行から引く",
      rows: [tool, ["架空の薬", 2, "消耗", "一"], ["架空の薬", 4, "消耗", "二"]],
      left: ["架空の薬｜1｜消耗｜二"],
    },
    {
      title: "種別と効果を書き換えた行も同じアイテムとして引く",
      rows: [["体力型の道具", 1, "武器", "覚え書き"], medicine],
      left: [],
    },
    {
      title: "名称の違う行は残す",
      rows: [["前の品", 5, "消耗", "回復"], tool, medicine],
      left: ["前の品｜5｜消耗｜回復"],
    },
    {
      title: "個数が 0 か空の行は残す",
      rows: [["架空の薬", 0, "", "一"], ["架空の薬", "", "", "二"], tool, medicine],
      left: ["架空の薬｜0｜｜一", "架空の薬｜｜｜二"],
    },
  ] as const)("別の型を選ぶと前の型のアイテムを回収する：$title", async ({ rows, left }) => {
    const page = openChosen(rows);
    await page.field("幸運型").setValue();
    expect(page.field("幸運型").element.checked).toBe(true);
    expect(rowsOf(page)).toEqual([...left, ...itemRows("幸運型")]);
  });

  it.each([
    { title: "使った", rows: [tool, ["架空の薬", 3, "消耗", "回復"]], lacking: "架空の薬 2" },
    {
      title: "名称を書き換えた",
      rows: [["借りた道具", 1, "常備", "架空の効果"], medicine],
      lacking: "体力型の道具 1",
    },
    { title: "全部消した", rows: [], lacking: "体力型の道具 1、架空の薬 5" },
  ] as const)("前の型のアイテムが足りない間は別の型を選べない：$title", ({ rows, lacking }) => {
    const { field, texts } = openChosen(rows);
    const names = ["体力型", "敏捷型", "知性型", "精神型", "幸運型"];
    expect(names.filter((name) => field(name).element.checked)).toEqual(["体力型"]);
    expect(names.filter((name) => !field(name).element.disabled)).toEqual(["体力型"]);
    expect(texts("#regulation .note")).toContain(
      `体力型のアイテムが所持品に足りないので、別の探索者セットに変更できません（不足：${lacking}）`.replaceAll(" ", ""),
    );
  });

  it("足りないアイテムを所持品に戻すと別の型を選べる", async () => {
    const page = openChosen([tool, ["架空の薬", 3, "消耗", "回復"]]);
    const notes = () => page.texts("#regulation .note").length;
    const before = notes();
    await page.write("所持品の個数", "5", 1);
    expect(notes()).toBe(before - 1);
    await page.field("幸運型").setValue();
    expect(rowsOf(page)).toEqual(itemRows("幸運型"));
  });
});

describe("所持金", () => {
  it("自動計算はセッション履歴の G と収支履歴の和とその内訳を出して、フッターの経験値の前にも和を出す", async () => {
    const { texts, values, write } = openPage();
    await write("セッションの G", "1000");
    await write("収支履歴", "品::-500*2 / 売却::+300");
    expect([values("所持金"), texts("#gold .caption"), texts("footer p")]).toEqual([
      ["5,300"],
      ["セッション履歴のG6,000＋収支履歴-700＝5,300"],
      ["所持金5,300G", "経験値[総計]0−世界干渉LV0＝残り0"],
    ]);
  });

  it("自動計算をやめて書いた額を、フッターにも出す", async () => {
    const { field, texts, write } = openPage();
    await field("自動計算").setValue(false);
    await write("所持金", "1234");
    expect(texts("footer .gold")).toEqual(["所持金1,234G"]);
  });

  it("収支履歴に全角で書いた金額は、欄を離れると半角にして 3 桁ごとに区切って、所持金に足す", async () => {
    const { values, write } = openPage();
    await write("収支履歴", "剣：：－１０００＊２");
    expect([values("収支履歴"), values("所持金")]).toEqual([["剣::-1,000*2"], ["3,000"]]);
  });

  it("収支履歴にプレースホルダーを出す", () => {
    expect(openPage().field("収支履歴").attributes("placeholder")).toBe(
      "例）購入した品::-500*2 / 素材の売却::+300",
    );
  });
});
