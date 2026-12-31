import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import { h } from "vue";
import MarkupView from "../../src/components/MarkupView";
import { formattedTransactions } from "../../src/sheet/transaction-formatting";

const htmlOf = (text: string) =>
  mount(() => h(MarkupView, { nodes: formattedTransactions(text, Math.floor).body }))
    .html()
    .replace(/\s*\n\s*/g, "");

it.each([
  { text: "素材の売却::+300", html: '素材の売却::<strong class="income">+300</strong>' },
  { text: "水::-500*2", html: '水::<strong class="expense">-500*2</strong>' },
  { text: "剣::-1000*2", html: '剣::<strong class="expense">-1,000*2</strong>' },
  { text: "剣::-1,234,5678", html: '剣::<strong class="expense">-12,345,678</strong>' },
  { text: "もらい物::0", html: 'もらい物::<strong class="">0</strong>' },
  { text: "分け前::1/3", html: '分け前::<strong class="">1/3</strong>' },
  {
    text: "**水::-5** / 薬::7",
    html: '<strong>水::<strong class="expense">-5</strong></strong> / 薬::<strong class="income">7</strong>',
  },
  { text: "10:30 に集合", html: "10:30 に集合" },
])("「$text」の金額を目立たせる", ({ text, html }) => {
  expect(htmlOf(text)).toContain(html);
});

it("1 行目の大きな見出しは、ほかの複数行の文字と同じく見出しに分ける", () => {
  expect(formattedTransactions("# 帳簿\n水::-5", Math.floor).heading).toEqual(["帳簿"]);
});
