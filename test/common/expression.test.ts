import { expect, it } from "vitest";
import { evaluate } from "../../src/common/expression";

it.each([
  { expression: "", value: 0 },
  { expression: "120", value: 120 },
  { expression: "-5", value: -5 },
  { expression: "100+20", value: 120 },
  { expression: "100+20*2", value: 140 },
  { expression: "10-4-3", value: 3 },
  { expression: "(100+20)*2", value: 240 },
  { expression: "10/4", value: 2.5 },
  { expression: "1,000 + 500", value: 1500 },
  { expression: "1,234,567", value: 1_234_567 },
])("「$expression」は $value", ({ expression, value }) => {
  expect(evaluate(expression)).toBe(value);
});

it.each(["100+", "*2", "(100+20", "100+20)", "1/0", "百", "100百", "100 20", "1,2", "1,0000"])(
  "「%s」は計算できない",
  (expression) => {
    expect(evaluate(expression)).toBeUndefined();
  },
);
