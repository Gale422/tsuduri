import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import { disclosureKey } from "../../src/sheet/mask";
import type { SheetTable } from "../../src/sheet/table";
import ValueTable from "../../src/sheet/ValueTable.vue";
import { textsIn } from "../texts";

const named: SheetTable = {
  columns: ["値", "効果"],
  rows: [{ name: "甲", values: ["1", "**強い**"] }, { values: ["2", ""] }],
};
const unnamed: SheetTable = { columns: ["値", "効果"], rows: [{ values: ["1", "強い"] }] };

/** 見せる欄を shows で決めて、表を出す */
const open = (table: SheetTable, shows: (field?: string) => boolean = () => true) =>
  mount(ValueTable, { props: table, global: { provide: { [disclosureKey]: shows } } });

it.each([
  { title: "名前のある行", table: named, lines: ["値効果", "甲1強い", "2"], heads: 3 },
  { title: "名前のない行だけ", table: unnamed, lines: ["値効果", "1強い"], heads: 2 },
])("$title の表は、書式を変換して $lines と出す", ({ table, lines, heads }) => {
  const page = open(table);
  expect(textsIn(page, "tr")).toEqual(lines);
  expect(page.findAll("thead th")).toHaveLength(heads);
});

it("行が後から変わると、名前の列も合わせて変える", async () => {
  const page = open(unnamed);
  await page.setProps(named);
  expect(page.findAll("tr").map((line) => line.element.childElementCount)).toEqual([3, 3, 3]);
});

it("行がなければ「なし」と出す", () => {
  expect(open({ ...named, rows: [] }).text()).toBe("なし");
});

it("名前で決まった欄だけを見せる時は、値を全部伏せて、行の名前は出す", () => {
  const page = open(named, (field) => field !== undefined);
  expect(textsIn(page, "tr").map((line) => line.slice(0, 2))).toEqual(["値効", "甲", ""]);
  expect(page.findAll('[aria-label="非公開"]')).toHaveLength(4);
});
