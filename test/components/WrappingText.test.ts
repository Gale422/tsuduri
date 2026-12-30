import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import WrappingText from "../../src/components/WrappingText.vue";

it.each([
  { title: "続けて書いた文", modelValue: "", written: "一行目\n二行目\r\n三行目", text: "一行目二行目三行目" },
  { title: "改行だけを足した文", modelValue: "一行目", written: "一行目\n", text: "一行目" },
])("$title から改行を除く", async ({ modelValue, written, text }) => {
  const wrapper = mount(WrappingText, { props: { modelValue, label: "説明" } });
  await wrapper.get("textarea").setValue(written);
  expect(wrapper.emitted("update:modelValue") ?? []).toEqual(text === modelValue ? [] : [[text]]);
  expect(wrapper.get("textarea").element.value).toBe(text);
});
