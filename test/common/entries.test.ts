import { describe, expect, it } from "vitest";
import { decoded, encoded, entriesOf, innerName, textIn } from "../../src/common/entries";

describe("項目に書く文字", () => {
  it.each([
    { text: "文字 'a' ＆", code: "文字 'a' ＆" },
    { text: '<b>"太字" & 斜体</b>', code: "&lt;b&gt;&quot;太字&quot; &amp; 斜体&lt;/b&gt;" },
    { text: "一\n二\n\n三", code: "一&lt;br&gt;二&lt;br&gt;&lt;br&gt;三" },
    { text: "&lt;br&gt;&amp;lt;", code: "&amp;lt;br&amp;gt;&amp;amp;lt;" },
  ])("$text は $code と書いて、元に戻せる", ({ text, code }) => {
    expect(encoded(text)).toBe(code);
    expect(decoded(code)).toBe(text);
  });

  it("手で書いた「<br>」は、読み戻すと改行になる", () => {
    expect(decoded(encoded("一<br>二"))).toBe("一\n二");
  });
});

it.each([
  { outer: "history", inner: "exp", name: "historyExp" },
  { outer: "ability", inner: "体力", name: "ability体力" },
  { outer: "", inner: "exp", name: "exp" },
  { outer: "history", inner: "", name: "history" },
])("「$outer」の中の「$inner」の名前は「$name」", ({ outer, inner, name }) => {
  expect(innerName(outer, inner)).toBe(name);
});

describe("値を書いた項目", () => {
  it.each([
    { title: "文字", value: "<値>", entries: { 名: "&lt;値&gt;" } },
    { title: "0", value: 0, entries: { 名: "0" } },
    { title: "負の小数", value: -1.5, entries: { 名: "-1.5" } },
    { title: "真", value: true, entries: { 名: "1" } },
    { title: "偽", value: false, entries: {} },
    { title: "空の文字列", value: "", entries: {} },
    { title: "undefined", value: undefined, entries: {} },
    { title: "名前の付いた値", value: { a: 1, b: { c: 2 } }, entries: { 名A: "1", 名BC: "2" } },
    { title: "並んだ値", value: [1, undefined, { a: [2] }], entries: { 名1: "1", 名3A1: "2" } },
  ])("$title", ({ value, entries }) => {
    expect(Object.fromEntries(entriesOf("名", value))).toEqual(entries);
  });
});

it.each([
  { title: "書いた文字を戻す", entries: { 名: "一&lt;br&gt;二" }, text: "一\n二" },
  { title: "ない項目は空の文字列", entries: {}, text: "" },
  { title: "文字でない値の項目は空の文字列", entries: { 名: 1 }, text: "" },
])("項目を読む時に、$title", ({ entries, text }) => {
  expect(textIn(entries, "名")).toBe(text);
});
