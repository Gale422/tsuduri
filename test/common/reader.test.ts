import { describe, expect, it } from "vitest";
import type { Entries } from "../../src/common/entries";
import {
  accepts,
  adjusted,
  atMost,
  fields,
  filledListOf,
  fixedListOf,
  flag,
  listOf,
  number,
  numberField,
  oneOf,
  optional,
  readEntries,
  someOf,
  text,
  words,
} from "../../src/common/reader";
import type { Field, Reader } from "../../src/common/reader";

describe.each([
  {
    kind: "文字列",
    read: text("初め"),
    accepted: ["", "文字"],
    rejected: [undefined, null, 1, ["文字"]],
    initial: "初め",
  },
  {
    kind: "真偽の値",
    read: flag(true),
    accepted: [true, false],
    rejected: [undefined, null, 0, "false"],
    initial: true,
  },
  {
    kind: "数",
    read: number(5),
    accepted: [0, -1.5],
    rejected: [undefined, null, "1", NaN, Infinity],
    initial: 5,
  },
  {
    kind: "数値の欄の値",
    read: numberField(5),
    accepted: ["", 0, -1.5],
    rejected: [undefined, null, "1", NaN, Infinity],
    initial: 5,
  },
  {
    kind: "選択肢の 1 つ",
    read: oneOf(["", "甲", "乙"], "甲"),
    accepted: ["", "乙"],
    rejected: [undefined, null, "丙", ["乙"]],
    initial: "甲",
  },
  {
    kind: "選択肢の組",
    read: someOf(["甲", "乙", "丙"], 2),
    accepted: [[], ["乙", "甲"]],
    rejected: [undefined, null, "甲", ["丁"]],
    initial: [],
  },
  {
    kind: "語の組",
    read: words(),
    accepted: [[], ["甲", "乙"]],
    rejected: [undefined, null, "甲", [""], ["甲,乙"], [1]],
    initial: [],
  },
  {
    kind: "読んだ後に直す文字列",
    read: adjusted(text("初め"), (value) => value.trim()),
    accepted: ["", "文字"],
    rejected: [undefined, null, 1],
    initial: "初め",
  },
  {
    kind: "配列",
    read: listOf(text(), () => ["初め"]),
    accepted: [[], ["文字"]],
    rejected: [undefined, null, "文字", { 0: "文字" }],
    initial: ["初め"],
  },
  {
    kind: "2 個までの配列",
    read: atMost(2, listOf(text())),
    accepted: [[], ["一", "二"]],
    rejected: [undefined, null, "文字"],
    initial: [],
  },
  {
    kind: "1 個以上の配列",
    read: filledListOf(text("初め")),
    accepted: [["文字"], ["", "文字"]],
    rejected: [undefined, null, "文字", []],
    initial: ["初め"],
  },
  {
    kind: "ちょうど 2 個の配列",
    read: fixedListOf(text("初め"), 2),
    accepted: [["文字", ""]],
    rejected: [undefined, null, "文字", []],
    initial: ["初め", "初め"],
  },
  {
    kind: "決まった項目の組",
    read: fields({ name: text("初め"), count: number(1) }),
    accepted: [{ name: "", count: 0 }],
    rejected: [undefined, null, "文字", [], { 知らない項目: 1 }],
    initial: { name: "初め", count: 1 },
  },
  {
    kind: "なくてもよい項目のある組",
    read: fields<{ name: string; memo?: string }>({ name: text(), memo: optional(text("初め")) }),
    accepted: [{ name: "名" }, { name: "名", memo: "" }],
    rejected: [undefined, null, {}],
    initial: { name: "" },
  },
])("$kind", ({ read, accepted, rejected, initial }) => {
  it.each(accepted.map((value) => ({ value })))("$value はそのまま読む", ({ value }) => {
    expect(read(value)).toEqual(value);
    expect(accepts(read as Reader<unknown>, value)).toBe(true);
  });

  it.each(rejected.map((value) => ({ value })))("$value からは初めの値を読む", ({ value }) => {
    expect(read(value)).toEqual(initial);
    expect(accepts(read as Reader<unknown>, value)).toBe(false);
  });
});

it("項目の並ぶ順が違っても、形に合う", () => {
  const read = fields({ name: text(), count: number(1) });
  expect(accepts(read, { count: 2, name: "名" })).toBe(true);
});

it.each([
  {
    kind: "配列と項目の組",
    read: listOf(fields({ name: text(), count: number(1) })),
    value: [{ name: "名", count: "2" }, { name: 1 }, null],
    expected: [{ name: "名", count: 1 }, { name: "", count: 1 }, { name: "", count: 1 }],
  },
  {
    kind: "選択肢の組",
    read: someOf(["甲", "乙", "丙"], 2),
    value: ["乙", "丁", "乙", "丙", "甲"],
    expected: ["乙", "丙"],
  },
  {
    kind: "なくてもよい項目のある組",
    read: fields<{ memo?: string }>({ memo: optional(text("初め")) }),
    value: { memo: null },
    expected: { memo: "初め" },
  },
  { kind: "語の組", read: words(), value: ["一", "", "二,三", 4, "五"], expected: ["一", "五"] },
  { kind: "読んだ後に直す文字列", read: adjusted(text(), (value) => value.trim()), value: " 文字 ", expected: "文字" },
  { kind: "2 個までの配列", read: atMost(2, listOf(text())), value: ["一", "二", "三"], expected: ["一", "二"] },
  { kind: "1 個以上の配列", read: filledListOf(text("初め")), value: [1, "文字"], expected: ["初め", "文字"] },
  { kind: "足りない決まった個数の配列", read: fixedListOf(text(), 2), value: ["一"], expected: ["一", ""] },
  { kind: "多い決まった個数の配列", read: fixedListOf(text(), 2), value: ["一", "二", "三"], expected: ["一", "二"] },
])("$kind は、形に合う中身を残して読む", ({ read, value, expected }) => {
  expect(read(value)).toEqual(expected);
  expect(accepts(read as Reader<unknown>, value)).toBe(false);
});

describe("項目に書いて読み戻す", () => {
  it.each([
    { kind: "文字列", field: text("初め"), value: "一\n二", entries: { 名: "一&lt;br&gt;二" } },
    { kind: "空の文字列", field: text("初め"), value: "", entries: {} },
    { kind: "真", field: flag(false), value: true, entries: { 名: "1" } },
    { kind: "偽", field: flag(true), value: false, entries: {} },
    { kind: "数", field: number(5), value: 0, entries: { 名: "0" } },
    { kind: "数値の欄の値", field: numberField(5), value: -1.5, entries: { 名: "-1.5" } },
    { kind: "空の数値の欄", field: numberField(5), value: "", entries: {} },
    { kind: "選択肢の 1 つ", field: oneOf(["", "甲"], ""), value: "甲", entries: { 名: "甲" } },
    { kind: "空の選択肢", field: oneOf(["", "甲"], "甲"), value: "", entries: {} },
    { kind: "選択肢の組", field: someOf(["甲", "乙", "丙"], 2), value: ["乙", "甲"], entries: { 名: "乙,甲" } },
    { kind: "空の選択肢の組", field: someOf(["甲"], 2), value: [], entries: {} },
    { kind: "語の組", field: words(), value: ["一", "二"], entries: { 名: "一,二" } },
    { kind: "配列", field: listOf(text()), value: ["一", "", "三"], entries: { 名Num: "3", 名1: "一", 名3: "三" } },
    { kind: "空の配列", field: listOf(text(), () => ["初め"]), value: [], entries: { 名Num: "0" } },
    { kind: "2 個までの配列", field: atMost(2, listOf(text())), value: ["一"], entries: { 名Num: "1", 名1: "一" } },
    { kind: "1 個以上の配列", field: filledListOf(text("初め")), value: [""], entries: { 名Num: "1" } },
    { kind: "ちょうど 2 個の配列", field: fixedListOf(text("初め"), 2), value: ["", "二"], entries: { 名Num: "2", 名2: "二" } },
    {
      kind: "決まった項目の組",
      field: fields({ a: text(), b: numberField(), c: flag(true) }, { b: "", c: "check" }),
      value: { a: "一", b: 2, c: true },
      entries: { 名A: "一", 名: "2", 名Check: "1" },
    },
    {
      kind: "項目の組の配列",
      field: listOf(fields({ a: text(), b: listOf(text()) })),
      value: [{ a: "一", b: ["二"] }, { a: "", b: [] }],
      entries: { 名Num: "2", 名1A: "一", 名1BNum: "1", 名1B1: "二", 名2BNum: "0" },
    },
  ] as { kind: string; field: Field<unknown>; value: unknown; entries: Entries }[])(
    "$kind",
    ({ field, value, entries }) => {
      expect(Object.fromEntries(field.toEntries(value, "名"))).toEqual(entries);
      expect(field(field.fromEntries(entries, "名"))).toEqual(value);
    },
  );

  it.each([
    { kind: "文字列", field: text("初め"), value: "" },
    { kind: "真偽の値", field: flag(true), value: false },
    { kind: "数値の欄の値", field: numberField(5), value: "" },
    { kind: "配列", field: listOf(text(), () => ["初め"]), value: [] },
    { kind: "決まった項目の組", field: fields({ a: text("初め") }), value: { a: "" } },
  ] as { kind: string; field: Field<unknown>; value: unknown }[])(
    "項目が 1 つもなければ、$kind は初めの値でなく空の値にする",
    ({ field, value }) => {
      expect(readEntries(field, {})).toEqual(value);
    },
  );

  it.each([
    { kind: "数でない文字の数値の欄", field: numberField(5), entries: { 名: "二" }, value: 5 },
    { kind: "選択肢にない文字", field: oneOf(["", "甲"], "甲"), entries: { 名: "丙" }, value: "甲" },
    { kind: "数でない個数の配列", field: listOf(text()), entries: { 名Num: "二", 名1: "一" }, value: [] },
    { kind: "負の個数の配列", field: listOf(text()), entries: { 名Num: "-1", 名1: "一" }, value: [] },
    { kind: "多い決まった個数の配列", field: fixedListOf(text(), 1), entries: { 名Num: "2", 名1: "一", 名2: "二" }, value: ["一"] },
  ] as { kind: string; field: Field<unknown>; entries: Entries; value: unknown }[])(
    "$kind は、受け付ける形に直して読む",
    ({ field, entries, value }) => {
      expect(field(field.fromEntries(entries, "名"))).toEqual(value);
    },
  );
});

it("初めの値は、読むたびに新しく作る", () => {
  const read = fields({ names: listOf(text()) });
  expect(read(undefined).names).not.toBe(read(undefined).names);
});
