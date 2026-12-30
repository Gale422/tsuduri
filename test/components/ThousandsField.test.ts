import { mount } from "@vue/test-utils";
import type { Component } from "vue";
import { expect, it } from "vitest";
import AmountField from "../../src/components/AmountField.vue";
import ExpressionField from "../../src/components/ExpressionField.vue";

it.each([
  { written: "100+20", wrong: "false" },
  { written: "", wrong: "false" },
  { written: "100+", wrong: "true" },
  { written: "百", wrong: "true" },
])("式の欄が「$written」の時に、誤りの色にするかは $wrong", ({ written, wrong }) => {
  const field = mount(ExpressionField, { props: { label: "欄", modelValue: written } });
  expect(field.attributes("aria-invalid")).toBe(wrong);
});

/** 欄に written を書いた時の値と、書いている間と欄を離れた後に出ている文字 */
async function write(field: Component, written: string) {
  const wrapper = mount(field, {
    props: {
      label: "欄",
      modelValue: "",
      "onUpdate:modelValue": (modelValue: unknown) => wrapper.setProps({ modelValue }),
    },
  });
  const input = wrapper.get("input");
  await input.setValue(written);
  const writing = input.element.value;
  await input.trigger("blur");
  return { value: wrapper.props("modelValue"), writing, left: input.element.value };
}

it.each([
  { written: "5000", value: 5000, left: "5,000" },
  { written: "5,000", value: 5000, left: "5,000" },
  { written: "5,0000", value: 50000, left: "50,000" },
  { written: "５，０００", value: 5000, left: "5,000" },
  { written: "-1234567", value: -1234567, left: "-1,234,567" },
  { written: "999", value: 999, left: "999" },
  { written: "0", value: 0, left: "0" },
  { written: "", value: "", left: "" },
  { written: "1.5", value: "", left: "" },
  { written: "千", value: "", left: "" },
])("整数の欄に「$written」と書くと、値は「$value」で、離れると「$left」になる", async ({ written, value, left }) => {
  expect(await write(AmountField, written)).toEqual({ value, writing: written, left });
});

it.each([
  { written: "5000", value: "5000", left: "5,000" },
  { written: "5,000", value: "5000", left: "5,000" },
  { written: "1000+200*20000", value: "1000+200*20000", left: "1,000+200*20,000" },
  { written: "1000+", value: "1000+", left: "1,000+" },
])("式の欄に「$written」と書くと、値は「$value」で、離れると「$left」になる", async ({ written, value, left }) => {
  expect(await write(ExpressionField, written)).toEqual({ value, writing: written, left });
});
