import { expect, it } from "vitest";
import { evaluate, halfWidthExpression } from "../../src/common/expression";

it.each([
  { expression: "", value: 0 },
  { expression: "120", value: 120 },
  { expression: "-5", value: -5 },
  { expression: "100+20", value: 120 },
  { expression: "100+20*2", value: 140 },
  { expression: "10-4-3", value: 3 },
  { expression: "(100+20)*2", value: 240 },
  { expression: "10/5", value: 2 },
  { expression: "1,000 + 500", value: 1500 },
  { expression: "1,234,567", value: 1_234_567 },
])("「$expression」は $value", ({ expression, value }) => {
  expect(evaluate(expression, Math.ceil)).toBe(value);
});

it.each([
  { expression: "10/4", up: 3, down: 2 },
  { expression: "-10/4", up: -3, down: -2 },
  { expression: "-1/3", up: -1, down: 0 },
  { expression: "10-10/4", up: 7, down: 8 },
  { expression: "10/4*3+7/2", up: 13, down: 9 },
  { expression: "100/(1/2)", up: 100, down: undefined },
])("「$expression」は、割り算 1 回ごとに端数を切り上げると $up で、切り捨てると $down", ({ expression, up, down }) => {
  expect([evaluate(expression, Math.ceil), evaluate(expression, Math.floor)]).toEqual([up, down]);
});

it.each(["100+", "*2", "(100+20", "100+20)", "1/0", "百", "100百", "100 20", "1,2", "1,0000"])(
  "「%s」は計算できない",
  (expression) => {
    expect(evaluate(expression, Math.ceil)).toBeUndefined();
  },
);

it.each([
  { written: "１００＋２０", half: "100+20" },
  { written: "（１０－４）＊２／３", half: "(10-4)*2/3" },
  { written: "１，０００　＋　５", half: "1,000 + 5" },
  { written: "ー５００", half: "-500" },
  { written: "−５００", half: "-500" },
  { written: "１０ー３", half: "10-3" },
  { written: "５＊ー３", half: "5*-3" },
  { written: "約 １００", half: "約 100" },
  { written: "ヒーロー１００", half: "ヒーロー100" },
])("全角の「$written」は、半角の「$half」になる", ({ written, half }) => {
  expect(halfWidthExpression(written)).toBe(half);
});
