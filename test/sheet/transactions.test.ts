import { expect, it } from "vitest";
import {
  onlyTransactionsInComment,
  sumOfTransactions,
  tidiedTransactions,
  withTransaction,
} from "../../src/sheet/transactions";

it.each([
  { text: "", total: 0 },
  { text: "金額のない文 500", total: 0 },
  { text: "10:30 に集合", total: 0 },
  { text: "購入した品::-500*2 / 素材の売却::+300", total: -700 },
  { text: "購入::-500\n売却::300", total: -200 },
  { text: "購入::-1,000", total: -1000 },
  { text: "売却::+1,234,567", total: 1234567 },
  { text: "購入::-1,500*2 / 売却::+300", total: -2700 },
  { text: "売却::+1,234,5678", total: 12345678 },
  { text: "売却::+10,20*1,0", total: 10200 },
  { text: "売却::+1000, 2個", total: 1000 },
  { text: "分け前::+500+300-100", total: 700 },
  { text: "分け前::+1000/3*2 / 会費::+10/4", total: 668 },
])("「$text」の収支は $total", ({ text, total }) => {
  expect(sumOfTransactions(text, Math.floor)).toBe(total);
});

it("コメントアウトの行を金額の式だけにしても、収支は変わらない", () => {
  const comment = "//購入::-1,234,5678 / 売却::+300";
  const only = onlyTransactionsInComment(comment);
  expect(only).toBe("//::-1,234,5678::+300");
  expect(sumOfTransactions(only, Math.floor)).toBe(sumOfTransactions(comment, Math.floor));
});

it.each([
  { text: "", added: "薬 2個 ::+1,000*2" },
  { text: "水::-5", added: "水::-5\n薬 2個 ::+1,000*2" },
  { text: "水::-5\n", added: "水::-5\n薬 2個 ::+1,000*2" },
])("「$text」に 1 行を書き足すと「$added」になる", ({ text, added }) => {
  expect(withTransaction(text, "薬 2個", "+1000*2")).toBe(added);
});

it.each([
  { text: "剣::-1000*2 / 薬::+300", tidied: "剣::-1,000*2 / 薬::+300" },
  { text: "剣::-1,234,5678", tidied: "剣::-12,345,678" },
  { text: "剣：：－１０００＊２\n薬：：５，０００", tidied: "剣::-1,000*2\n薬::5,000" },
  { text: "コーヒー：：ー５００", tidied: "コーヒー::-500" },
  { text: "会費：:−１０００／３", tidied: "会費::-1,000/3" },
  { text: "売却：：＋３００、２個", tidied: "売却::+300、２個" },
  { text: "水：：－５００（２本分）", tidied: "水::-500（２本分）" },
  { text: "水：：５００　＋　３０", tidied: "水::500　＋　３０" },
])("「$text」は、金額だけを半角にして区切った「$tidied」になる", ({ text, tidied }) => {
  expect(tidiedTransactions(text)).toBe(tidied);
});

it.each([
  "１０：３０ に 1000 人が集合：：（未定）",
  "剣：：（１０００＋５００）",
  "剣：：　１０００",
  "剣：：＋－１０００",
])("「::」のすぐ後ろに金額の式が続かない「%s」は、書いた文字のまま", (text) => {
  expect(tidiedTransactions(text)).toBe(text);
});
