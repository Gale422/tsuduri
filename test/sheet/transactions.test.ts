import { expect, it } from "vitest";
import { onlyTransactions, sumOfTransactions } from "../../src/sheet/transactions";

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
])("「$text」の収支は $total", ({ text, total }) => {
  expect(sumOfTransactions(text)).toBe(total);
});

it("金額の式だけにしても、収支は変わらない", () => {
  const text = "購入::-1,234,5678 / 売却::+300";
  expect(onlyTransactions(text)).toBe("::-1,234,5678::+300");
  expect(sumOfTransactions(onlyTransactions(text))).toBe(sumOfTransactions(text));
});
