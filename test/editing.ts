import type { VueWrapper } from "@vue/test-utils";
import { vi } from "vitest";
import { textsIn } from "./texts";

type Field = HTMLInputElement & HTMLSelectElement;

/** シートの入力画面 page の操作。欄は、読み上げの名前か、囲む label の文字で探す */
export function operationsOn(page: VueWrapper) {
  const fields = (name: string) => [
    ...page.findAll<Field>(`[aria-label="${name}"]`),
    ...page
      .findAll("label")
      .filter((label) => label.text() === name)
      .map((label) => label.get<Field>("input, select")),
  ];
  const field = (name: string, index = 0) => fields(name)[index]!;

  /** 名前か文字が name のボタンを押す */
  async function press(name: string, index = 0) {
    const buttons = page
      .findAll("button")
      .filter((button) => (button.attributes("aria-label") ?? button.text()) === name);
    await buttons[index]!.trigger("click");
  }

  /** 保存の要求の返事が届くまで待つ */
  async function untilSaved() {
    const state = () => page.find(".state");
    await vi.waitUntil(() => !state().exists() || state().text() !== "保存中...", { interval: 1 });
  }

  return {
    fields,
    field,
    press,
    untilSaved,
    /** 当てはまる要素の、空白を除いた文字 */
    texts: (selector: string) => textsIn(page, selector),
    /** 同じ名前の欄すべての値 */
    values: (name: string) => fields(name).map(({ element }) => element.value),
    /** 欄に書いてから、欄を離れる */
    async write(name: string, text: string, index = 0) {
      await field(name, index).setValue(text);
      await field(name, index).trigger("change");
      await field(name, index).trigger("blur");
    },
    /** 選択欄で、文字が text の選択肢を選ぶ */
    async choose(name: string, text: string, index = 0) {
      const options = field(name, index).findAll("option");
      await options.find((option) => option.text() === text)!.setValue();
    },
    /** 「保存」を押して、返事が届くまで待つ */
    async save() {
      await press("保存");
      await untilSaved();
    },
  };
}

/** 画面を離れようとした時に、ブラウザに確認を出させるか */
export const asksOnLeaving = () =>
  !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
