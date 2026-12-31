import { flushPromises, mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import TransactionsBox from "../../src/sheet/TransactionsBox.vue";

/** 「|」を、書く位置の印として書いた文字 */
const marked = (text: string, caret: number) => `${text.slice(0, caret)}|${text.slice(caret)}`;

/** 収支履歴に text を書いて、「|」の所に書く位置を置いたまま、書き終える */
async function finish(text: string) {
  const box = mount(TransactionsBox, {
    attachTo: document.body,
    props: {
      id: "box",
      title: "帳簿",
      money: "",
      modelValue: "書く前の文字",
      "onUpdate:modelValue": (modelValue: string) => box.setProps({ modelValue }),
      placeholder: "",
      note: "",
    },
  });
  const { element } = box.get("textarea");
  const caret = text.indexOf("|");
  element.focus();
  element.value = text.replace("|", "");
  element.setSelectionRange(caret, caret);
  // ブラウザは、書いた文字の input の後に、書き終えた時の change を起こす
  element.dispatchEvent(new Event("input"));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  await flushPromises();
  return { value: box.props("modelValue"), shown: marked(element.value, element.selectionStart) };
}

it.each([
  { text: "|剣::-1000", shown: "|剣::-1,000" },
  { text: "剣::-10|00", shown: "剣::-1,0|00" },
  { text: "剣：：－１０|００", shown: "剣::-1,0|00" },
  { text: "剣::-1,|0000", shown: "剣::-1|0,000" },
  { text: "剣::-1000,|", shown: "剣::-1,000,|" },
  { text: "𠮷::-1000\n薬::20|00\n", shown: "𠮷::-1,000\n薬::2,0|00\n" },
  { text: "剣::-1000|", shown: "剣::-1,000|" },
])("「$text」を書き終えると「$shown」になり、書く位置は同じ文字の後ろに残る", async ({ text, shown }) => {
  expect(await finish(text)).toEqual({ value: shown.replace("|", ""), shown });
});
