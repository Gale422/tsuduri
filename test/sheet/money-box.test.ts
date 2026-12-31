import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import { reactive } from "vue";
import type { Money } from "../../src/sheet/money";
import MoneyBox from "../../src/sheet/MoneyBox.vue";
import { operationsOn } from "../editing";

/** 計算した額が 5300 の、所持金のセクションを開く */
function open(first: Money) {
  const money = reactive(first);
  const box = mount(MoneyBox, {
    props: { id: "money", title: "手持ち", total: 5300, unit: "円", modelValue: money },
    slots: { default: "稼ぎ 6,000 ＋ 帳簿 -700" },
  });
  return { money, ...operationsOn(box) };
}

it("計算した額と、通貨の単位と、計算の内訳を出す", () => {
  const { values, texts } = open({ auto: true, amount: "" });
  expect([values("手持ち"), texts(".money")]).toEqual([
    ["5,300"],
    ["円自動計算稼ぎ6,000＋帳簿-700＝5,300"],
  ]);
});

it("自動計算をやめると計算した額が残って書き換えられて、自動計算に戻すと計算した額を出す", async () => {
  const { money, field, values, write } = open({ auto: true, amount: "" });
  const states = [[...values("手持ち"), field("手持ち").element.readOnly, { ...money }]];
  const record = () => states.push([...values("手持ち"), field("手持ち").element.readOnly, { ...money }]);
  await field("自動計算").setValue(false);
  record();
  await write("手持ち", "１２３４");
  record();
  await field("自動計算").setValue(true);
  record();
  expect(states).toEqual([
    ["5,300", true, { auto: true, amount: "" }],
    ["5,300", false, { auto: false, amount: "5300" }],
    ["1,234", false, { auto: false, amount: "1234" }],
    ["5,300", true, { auto: true, amount: "1234" }],
  ]);
});
