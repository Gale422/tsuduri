import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import NumberField from "../../src/components/NumberField.vue";
import type { NumberFieldValue } from "../../src/common/number-field-value";

function open(modelValue: NumberFieldValue) {
  const page = mount(NumberField, {
    props: {
      label: "数",
      modelValue,
      "onUpdate:modelValue": (value: NumberFieldValue) => page.setProps({ modelValue: value }),
    },
  });
  return { page, input: page.get("input") };
}

describe("書いて欄を離れた後の値", () => {
  it.each([
    { written: "12", value: 12, left: "12" },
    { written: "-3", value: -3, left: "-3" },
    { written: "0", value: 0, left: "0" },
    { written: "", value: "", left: "" },
    { written: "1.5", value: 1.5, left: "1.5" },
  ])("「$written」と書くと、値は「$value」で欄には「$left」が残る", async ({ written, value, left }) => {
    const { page, input } = open(7);
    await input.setValue(written);
    await input.trigger("blur");
    expect([page.props("modelValue"), input.element.value]).toEqual([value, left]);
  });

  it("数として読めない文字を、欄から消す", async () => {
    const { input } = open("");
    // ブラウザは、読めない文字を欄に出したまま、値を空の文字列にする
    const clear = vi.spyOn(input.element, "value", "set");
    await input.trigger("blur");
    expect(clear).toHaveBeenCalledExactlyOnceWith("");
  });
});
