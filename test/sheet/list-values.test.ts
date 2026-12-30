import { describe, expect, it } from "vitest";
import { commonListValuesOf, listText } from "../../src/sheet/list-values";
import { sampleSheet } from "../sample-game/game";

const letters = (count: number) => "字".repeat(count);

it("名前と二つ名から、書式の記号とルビの読みを除く", () => {
  const sheet = sampleSheet({ name: "|封神《ほうしん》", epithet: "**二つ名**" });
  expect(commonListValuesOf(sheet)).toEqual({ name: "封神", epithet: "二つ名", tags: [] });
});

describe("名前と二つ名", () => {
  it.each([
    { title: "合わせて 108 文字", name: letters(100), epithet: letters(6), expected: [letters(100), letters(6)] },
    { title: "合わせて 109 文字", name: letters(100), epithet: letters(7), expected: [letters(100), ""] },
    { title: "名前だけで 108 文字", name: letters(108), epithet: "", expected: [letters(108), ""] },
    { title: "名前だけで 109 文字", name: letters(109), epithet: "", expected: [`${letters(108)}...`, ""] },
    { title: "二つ名だけで 109 文字", name: "", epithet: letters(109), expected: ["", `${letters(108)}...`] },
  ])("括弧を含めて$title", ({ name, epithet, expected }) => {
    const values = commonListValuesOf(sampleSheet({ name, epithet }));
    expect([values.name, values.epithet]).toEqual(expected);
  });
});

it.each([
  { title: "200 文字に入る", tags: `印 ${letters(198)}`, expected: ["印", letters(198)] },
  { title: "絵文字も 1 文字と数えて 200 文字に入る", tags: `印 ${"🎲".repeat(198)}`, expected: ["印", "🎲".repeat(198)] },
  { title: "ちょうど 200 文字の後ろにもう 1 つある", tags: `印 ${letters(198)} 友`, expected: ["印", letters(198)] },
  { title: "200 文字を超える", tags: `印 友 ${letters(197)}`, expected: ["印", "友"] },
  { title: "1 つ目から 200 文字を超える", tags: letters(201), expected: [] },
  { title: "前と後ろに空白がある", tags: " 印 ", expected: ["印"] },
])("$title タグ", ({ tags, expected }) => {
  expect(commonListValuesOf(sampleSheet({ tags })).tags).toEqual(expected);
});

it.each([
  { text: "**文字**", expected: "文字" },
  { text: "**文字と字**", expected: "文字と..." },
])("1 行の欄の「$text」は、書式を除いて 3 文字で切ると「$expected」", ({ text, expected }) => {
  expect(listText(text, 3)).toBe(expected);
});
