import { describe, expect, it } from "vitest";
import { emptyBelonging, emptyItemEffect, newSheet } from "../../../src/kamigakari/sheet";
import type { Belonging, ItemEffect, SheetContent } from "../../../src/kamigakari/sheet";
import { openPage } from "./page";

/** change で中身を書き換えたシートの売却の窓を開く */
async function openSale(change: (sheet: SheetContent) => void) {
  const content = newSheet();
  change(content);
  const page = openPage({ content });
  await page.press("所持品を売却");
  return page;
}

/** 名称が「品」の所持品 1 種類だけを持つシートの、売却の窓を開く */
const openSaleOf = (belonging: Partial<Belonging>) =>
  openSale((sheet) => (sheet.belongings = [{ ...emptyBelonging(), name: "品", ...belonging }]));

/** 窓の行ごとの、名称と種別と持っている数 */
const goodsIn = ({ page }: ReturnType<typeof openPage>) =>
  page.findAll("dialog tbody tr").map((row) => row.text().replace(/\s+/g, " "));

/** 窓の「売却する」のボタン */
const sellButton = ({ page }: ReturnType<typeof openPage>) =>
  page.findAll<HTMLButtonElement>("dialog button").find((button) => button.text() === "売却する")!;

describe("売れる物", () => {
  it("名称を書いた、個数が 1 以上の所持品と装備品を並べる", async () => {
    const page = await openSale((sheet) => {
      sheet.belongings = [
        { ...emptyBelonging(), name: "薬", count: 3, kind: "消耗" },
        { ...emptyBelonging(), name: "使い切り", count: 0 },
        { ...emptyBelonging(), name: "数なし", count: "" },
        emptyBelonging(),
        { ...emptyBelonging(), name: "紐" },
      ];
      sheet.handItems[1]!.name = "丸盾";
      sheet.armors[0]!.name = "服";
      sheet.accessories[1]!.name = "輪";
    });
    expect(goodsIn(page)).toEqual([
      "薬 消耗3 G",
      "紐 1 G",
      "丸盾 装備品（盾）1 G",
      "服 装備品（鎧）1 G",
      "輪 装備品（装飾）1 G",
    ]);
  });

  it("売れる物がなければ、そのことを知らせて売るボタンを押せない", async () => {
    const page = await openSale(() => {});
    expect(page.texts("dialog p")).toEqual(["売れる物がありません。"]);
    expect(sellButton(page).element.disabled).toBe(true);
  });
});

it("「×5」の消耗は使用の有無に関わらず 1 組で 1G になることを注記に出す", async () => {
  const page = await openSaleOf({ kind: "消耗" });
  expect(page.texts("dialog .note")).toContain(
    "本で「×5」の価格になっている消耗は、使用の有無に関わらず1組で1Gです（残りが5個でも3個でも1G）。売却した後に、収支履歴の金額を直してください（例：聖水を3個売った時は「::+1*3」を「::+1」にする）。",
  );
});

describe("1 個の売値の初めの値", () => {
  it.each([
    { kind: "常備", price: 100, expected: "50" },
    { kind: "武器", price: 101, expected: "51" },
    { kind: "防具", price: 1, expected: "1" },
    { kind: "装飾", price: 0, expected: "0" },
    { kind: "思い出", price: 300, expected: "150" },
    { kind: "素材", price: 301, expected: "301" },
    { kind: "消耗", price: 300, expected: "1" },
    { kind: "消耗", price: "", expected: "1" },
    { kind: "素材", price: "", expected: "" },
    { kind: "常備", price: "", expected: "" },
  ] as const)("種別が「$kind」で価格が「$price」の所持品は「$expected」", async ({ kind, price, expected }) => {
    const page = await openSaleOf({ kind, price });
    expect(page.values("品の 1 個の売値")).toEqual([expected]);
  });

  const effect = (price: ItemEffect["price"]) => ({ ...emptyItemEffect(), price });
  it.each([
    { title: "価格だけ", price: 501, effects: [], expected: "251" },
    { title: "価格と追加効果の価格", price: 500, effects: [effect(300), effect(""), effect(1)], expected: "401" },
    { title: "追加効果の価格だけ", price: "", effects: [effect(300)], expected: "150" },
    { title: "どちらの価格もない", price: "", effects: [effect("")], expected: "" },
  ] as const)("装備品は、追加効果の価格も足した価格の半額：$title", async ({ price, effects, expected }) => {
    const page = await openSale((sheet) => {
      Object.assign(sheet.armors[0]!, { name: "服", price, effects });
    });
    expect(page.values("服の 1 個の売値")).toEqual([expected]);
  });
});

describe("売却", () => {
  /** sheet に、所持品 3 種類と装備品 3 つを書く */
  const fill = (sheet: SheetContent) => {
    sheet.transactions = "水::-500";
    sheet.belongings = [
      { ...emptyBelonging(), name: "薬", count: 5, kind: "消耗" },
      { ...emptyBelonging(), name: "断片", count: 3, kind: "素材", price: 300 },
      { ...emptyBelonging(), name: "寝袋", kind: "常備", price: 101 },
    ];
    Object.assign(sheet.handItems[0]!, { name: "剣", price: 1000 });
    Object.assign(sheet.handItems[1]!, { name: "盾", price: 501 });
    Object.assign(sheet.accessories[0]!, { name: "輪", price: 200 });
  };

  it("選んだ種類だけを、選んだ個数だけ手放して、収支履歴に 1 種類を 1 行で足す", async () => {
    const page = await openSale(fill);
    await page.write("薬の売る個数", "2");
    await page.write("断片の売る個数", "3");
    await page.write("剣の売る個数", "1");
    await page.write("盾の売る個数", "1");
    expect(page.texts("dialog b")).toEqual(["合計1,653G"]);
    await page.press("売却する");
    expect(page.page.find("dialog").exists()).toBe(false);
    expect([page.values("所持品の名称"), page.values("所持品の個数")]).toEqual([
      ["薬", "断片", "寝袋"],
      ["3", "0", "1"],
    ]);
    expect(["武器・盾の名称", "鎧の名称", "装飾の名称"].map(page.values)).toEqual([[], [""], ["輪", ""]]);
    expect(page.values("収支履歴")).toEqual([
      ["水::-500", "薬 2個売却 ::+1*2", "断片 3個売却 ::+300*3", "剣 1個売却 ::+500*1", "盾 1個売却 ::+251*1"].join(
        "\n",
      ),
    ]);
    expect(page.values("所持金")).toEqual([(5000 - 500 + 1653).toLocaleString()]);
  });

  it("欄で Enter キーを押しても、売らずに窓を開いたままにする", async () => {
    const page = await openSale(fill);
    await page.write("薬の売る個数", "2");
    // ブラウザは、欄で Enter キーを押した時に、窓の中のフォームの submit を起こす
    await page.page.get("dialog form").trigger("submit");
    expect(page.page.find("dialog").exists()).toBe(true);
    expect([page.values("所持品の個数"), page.values("収支履歴")]).toEqual([["5", "3", "1"], ["水::-500"]]);
  });

  it.each([
    { count: "1", price: "0", written: "品 1個売却 ::+0*1" },
    { count: "3", price: "10", written: "品 3個売却 ::+10*3" },
    { count: "2", price: "1000", written: "品 2個売却 ::+1,000*2" },
    { count: "", price: "10", written: "" },
    { count: "0", price: "10", written: "" },
    { count: "4", price: "10", written: "" },
    { count: "-1", price: "10", written: "" },
    { count: "1.5", price: "10", written: "" },
    { count: "1", price: "-1", written: "" },
    { count: "1", price: "1.5", written: "" },
    { count: "1", price: "", written: "" },
  ])("3 個持っている物を、個数「$count」と売値「$price」で売ると、収支履歴は「$written」", async ({ count, price, written }) => {
    const page = await openSaleOf({ count: 3 });
    await page.write("品の売る個数", count);
    await page.write("品の 1 個の売値", price);
    await page.press("売却する");
    expect(page.values("収支履歴")).toEqual([written]);
  });

  it.each([
    { count: "4", price: "300" },
    { count: "1.5", price: "300" },
    { count: "1", price: "-1" },
  ])("個数か売値が範囲の外の物は、合計に足さない：3 個持っている物を、個数「$count」と売値「$price」", async ({ count, price }) => {
    const page = await openSale(fill);
    await page.write("薬の売る個数", "2");
    await page.write("断片の売る個数", count);
    await page.write("断片の 1 個の売値", price);
    expect(page.texts("dialog b")).toEqual(["合計2G"]);
  });

  it("やめると何も変えずに窓を閉じる", async () => {
    const page = await openSale(fill);
    await page.write("薬の売る個数", "2");
    await page.press("やめる");
    expect(page.page.find("dialog").exists()).toBe(false);
    expect([page.values("所持品の個数"), page.values("収支履歴")]).toEqual([["5", "3", "1"], ["水::-500"]]);
  });
});
