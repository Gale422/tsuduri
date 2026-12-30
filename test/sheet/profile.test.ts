import { describe, expect, it } from "vitest";
import { ageLabelOf, genderSymbolOf } from "../../src/sheet/profile";

describe("性別の記号", () => {
  it.each([
    { symbol: "♂", texts: ["男", "男性", "オス", "male", "Man", "Ｍ", "♂", "男（見た目は女）"] },
    { symbol: "♀", texts: ["女", "女の子", "メス", "female", "Woman", "ｆ", "♀"] },
    { symbol: "⚧", texts: ["両性", "半陰陽", "男女", "FtM", "X", "ノンバイナリー", "non-binary"] },
    { symbol: "―", texts: ["無", "なし", "無性", "-", "―", "none"] },
    { symbol: "？", texts: ["", "不明", "秘密", "その他"] },
  ])("$texts は $symbol", ({ symbol, texts }) => {
    expect(texts.map(genderSymbolOf)).toEqual(texts.map(() => symbol));
  });
});

it.each([
  { age: "17", label: "17歳" },
  { age: "１７", label: "17歳" },
  { age: "17（外見は 12）", label: "17歳" },
  { age: "外見は２０", label: "外見は20歳" },
  { age: "17歳", label: "17歳" },
  { age: "不明", label: "不明" },
  { age: "", label: "" },
])("年齢の「$age」は「$label」と出す", ({ age, label }) => {
  expect(ageLabelOf(age)).toBe(label);
});
