import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import { disclosureKey } from "../../src/sheet/mask";
import TransactionsSection from "../../src/sheet/TransactionsSection.vue";
import { textsIn } from "../texts";

/** text を書いた収支履歴のセクションを開く。割り算の端数は切り捨てる */
const open = (text: string) =>
  mount(TransactionsSection, {
    props: { id: "book", title: "帳簿", field: "book", text, rounding: Math.floor },
    global: { provide: { [disclosureKey]: () => true } },
  });

it("書式を変換して、渡された端数の直し方で計算した金額を目立たせる", () => {
  const page = open("**水**::-500 / 分け前::10/4-2 / @[10/4]");
  expect(textsIn(page, ".formatted strong")).toEqual(["水", "-500", "10/4-2"]);
  expect(page.findAll(".expense, .income").map((amount) => amount.text())).toEqual(["-500"]);
  expect(textsIn(page, ".framed")).toEqual(["10/4＝2"]);
});

it("展開するまで高さを決めて出す", async () => {
  const page = open("水::-500");
  const states: unknown[] = [];
  for (let count = 0; count < 3; count++) {
    states.push([page.classes("limited"), page.get("button").text()]);
    await page.get("button").trigger("click");
  }
  expect(states).toEqual([
    [true, "帳簿を展開"],
    [false, "帳簿を畳む"],
    [true, "帳簿を展開"],
  ]);
});

it.each(["", "//水::-500"])("収支履歴が「%s」の時は、出す文字がないのでセクションを出さない",(text) => {
  expect(open(text).find("#book").exists()).toBe(false);
});
