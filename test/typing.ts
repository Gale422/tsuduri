import type { DOMWrapper } from "@vue/test-utils";

/** 文字の欄に text を書く。欄からはまだ離れない */
export async function typeText(input: Pick<DOMWrapper<HTMLInputElement>, "element" | "trigger">, text: string) {
  input.element.value = text;
  await input.trigger("input");
}
