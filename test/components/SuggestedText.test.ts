import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChoiceGroup } from "../../src/common/choice";
import SuggestedText from "../../src/components/SuggestedText.vue";
import { textsIn } from "../texts";
import { typeText } from "../typing";

function mountField(modelValue: string, suggestions: (string | ChoiceGroup)[] = ["猫", "犬"]) {
  const wrapper = mount(SuggestedText, {
    attachTo: document.body,
    props: {
      modelValue,
      suggestions,
      label: "動物",
      "onUpdate:modelValue": (value: string) => wrapper.setProps({ modelValue: value }),
    },
  });
  return {
    input: wrapper.get("input"),
    value: () => wrapper.props("modelValue"),
    candidates: () => wrapper.findAll(".suggestions > li"),
    texts: () => textsIn(wrapper, ".suggestions > li"),
    submenu: () => wrapper.findAll(".submenu > li"),
    submenuTexts: () => textsIn(wrapper, ".submenu > li"),
    /** 読み上げで、選んでいるものとして伝える要素の文字 */
    activeText() {
      const id = wrapper.get("input").attributes("aria-activedescendant");
      return id && document.getElementById(id)?.textContent.trim();
    },
  };
}

it.each(["", "犬", "候補にない鳥"])("値が「%s」の欄を押すと候補を全部並べる", async (modelValue) => {
  const { input, texts } = mountField(modelValue);
  await input.trigger("click");
  expect(texts()).toEqual(["猫", "犬"]);
});

it("書いている間は書いた文字を含む候補だけを並べる", async () => {
  const { input, texts } = mountField("猫");
  await typeText(input, "犬");
  expect(texts()).toEqual(["犬"]);
});

it.each(["", "犬", "候補にない鳥"])("値「%s」を欄に出す", (modelValue) => {
  expect(mountField(modelValue).input.element.value).toBe(modelValue);
});

it.each(["", "犬", "候補にない鳥"])("「%s」と書くと欄を離れた時に値になる", async (text) => {
  const { input, value } = mountField("猫");
  await typeText(input, text);
  expect(value()).toBe("猫");
  await input.trigger("change");
  expect(value()).toBe(text);
});

it("候補を押すとすぐ値になって一覧を閉じる", async () => {
  const { input, value, candidates } = mountField("猫");
  await input.trigger("click");
  await candidates()[1]!.trigger("click");
  expect([value(), input.element.value, candidates().length]).toEqual(["犬", "犬", 0]);
});

it.each([
  { event: "keydown", options: { key: "Escape" } },
  { event: "blur", options: {} },
])("候補の一覧は $event $options で閉じる", async ({ event, options }) => {
  const { input, candidates } = mountField("猫");
  await input.trigger("click");
  await input.trigger(event, options);
  expect(candidates()).toHaveLength(0);
});

it.each([
  { text: "", expanded: "true" },
  { text: "犬", expanded: "true" },
  { text: "鳥", expanded: "false" },
])("「$text」と書いた時に、候補の一覧が開いているかを $expanded と伝える", async ({ text, expanded }) => {
  const { input } = mountField("");
  expect(input.attributes("aria-expanded")).toBe("false");
  await typeText(input, text);
  expect(input.attributes("aria-expanded")).toBe(expanded);
});

it.each([
  { keys: ["ArrowDown", "ArrowDown", "Enter"], text: "猫" },
  { keys: ["ArrowDown", "ArrowDown", "ArrowDown", "Enter"], text: "犬" },
  { keys: ["ArrowDown", "ArrowUp", "Enter"], text: "犬" },
])("$keys を押すと「$text」を選ぶ", async ({ keys, text }) => {
  const { input, value } = mountField("");
  for (const key of keys) await input.trigger("keydown", { key });
  expect(value()).toBe(text);
});

it("キーで選んでいる候補を、読み上げに伝えて、見える所までスクロールする", async () => {
  const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockReturnValue();
  const { input, candidates, activeText } = mountField("");
  await input.trigger("click");
  const states = [activeText()];
  for (let count = 0; count < 2; count++) {
    await input.trigger("keydown", { key: "ArrowDown" });
    states.push(activeText());
  }
  expect(states).toEqual([undefined, "猫", "犬"]);
  expect(scroll.mock.contexts).toEqual(candidates().map(({ element }) => element));
});

it("長くてスクロールする候補の一覧にも、Tab キーでは止まらない", async () => {
  const { input, candidates } = mountField("");
  await input.trigger("click");
  expect(candidates()[0]!.element.parentElement!.getAttribute("tabindex")).toBe("-1");
});

it("候補の一覧の余白を押しても、欄からフォーカスを移さない", async () => {
  const { input, candidates } = mountField("");
  await input.trigger("click");
  const press = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
  candidates()[0]!.element.parentElement!.dispatchEvent(press);
  expect(press.defaultPrevented).toBe(true);
});

it.each([
  { title: "変換している間", options: { isComposing: true } },
  { title: "Safari で変換を決めた時", options: { keyCode: 229 } },
])("$titleのキーは、候補を選ぶのに使わない", async ({ options }) => {
  const { input, value, activeText } = mountField("");
  await input.trigger("click");
  await input.trigger("keydown", { key: "ArrowDown" });
  for (const key of ["ArrowDown", "Enter"]) await input.trigger("keydown", { key, ...options });
  expect([value(), activeText()]).toEqual(["", "猫"]);
});

describe("サブメニューのある候補", () => {
  const groupOf = (label: string): ChoiceGroup => ({
    label,
    choices: ["1匹", "2匹"].map((count) => ({ value: `${label}${count}`, label: count })),
  });
  const mountMenu = () => mountField("", ["なし", groupOf("猫"), groupOf("犬")]);

  it("押すと横に選択肢を出して、選択肢を押すとその値になって一覧を閉じる", async () => {
    const { input, value, candidates, submenu, submenuTexts } = mountMenu();
    await input.trigger("click");
    const closed = submenuTexts();
    await candidates()[2]!.trigger("click");
    expect([closed, submenuTexts(), value()]).toEqual([[], ["1匹", "2匹"], ""]);
    await submenu()[1]!.trigger("click");
    expect([value(), candidates().length]).toEqual(["犬2匹", 0]);
  });

  it("書いている間は、サブメニューの値も合わせた 1 列の候補から、書いた文字を含むものを並べる", async () => {
    const { input, value, candidates, texts } = mountMenu();
    await typeText(input, "2匹");
    expect(texts()).toEqual(["猫2匹", "犬2匹"]);
    await candidates()[0]!.trigger("click");
    expect(value()).toBe("猫2匹");
  });

  it.each([
    { keys: ["ArrowDown", "Enter"], text: "なし" },
    { keys: ["ArrowDown", "ArrowDown", "ArrowRight", "Enter"], text: "猫1匹" },
    { keys: ["ArrowDown", "ArrowDown", "Enter", "ArrowDown", "Enter"], text: "猫2匹" },
    { keys: ["ArrowUp", "ArrowRight", "ArrowUp", "Enter"], text: "犬2匹" },
    { keys: ["ArrowUp", "ArrowRight", "ArrowLeft", "ArrowUp", "Enter", "Enter"], text: "猫1匹" },
    { keys: ["ArrowDown", "ArrowRight", "ArrowLeft", "Enter"], text: "なし" },
  ])("$keys を押すと「$text」を選ぶ", async ({ keys, text }) => {
    const { input, value } = mountMenu();
    await input.trigger("click");
    for (const key of keys) await input.trigger("keydown", { key });
    expect(value()).toBe(text);
  });

  it.each([
    { keys: ["ArrowRight", "Enter"], text: "猫1匹" },
    { keys: ["Enter", "ArrowDown", "Enter"], text: "猫2匹" },
    { keys: ["ArrowDown", "Enter", "Enter"], text: "犬1匹" },
    { keys: ["ArrowUp", "Enter"], text: "なし" },
    { keys: ["ArrowLeft", "ArrowUp", "Enter"], text: "なし" },
  ])("押してサブメニューを開いた後に $keys を押すと「$text」を選ぶ", async ({ keys, text }) => {
    const { input, value, candidates } = mountMenu();
    await input.trigger("click");
    await candidates()[1]!.trigger("click");
    for (const key of keys) await input.trigger("keydown", { key });
    expect(value()).toBe(text);
  });

  it("キーで選んでいる選択肢を、読み上げに伝える", async () => {
    const { input, activeText } = mountMenu();
    await input.trigger("click");
    const states = [];
    for (const key of ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"]) {
      await input.trigger("keydown", { key });
      states.push(activeText());
    }
    expect(states).toEqual(["犬", "1匹", "2匹", "犬"]);
  });

  describe("マウスを乗せた時", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    /** 一覧を開いて、pointerType のポインターを index の候補へ順に乗せる。候補ごとに stay ミリ秒、少しずつ動かしながらとどまる */
    async function hover(pointerType: string, visits: { index: number; stay: number }[]) {
      const menu = mountMenu();
      await menu.input.trigger("click");
      for (const { index, stay } of visits) {
        await menu.candidates()[index]!.trigger("pointerenter", { pointerType });
        for (let time = 0; time < stay; time += 10) {
          await menu.candidates()[index]!.trigger("pointermove", { pointerType });
          await vi.advanceTimersByTimeAsync(10);
        }
        await menu.candidates()[index]!.trigger("pointerleave", { pointerType });
      }
      return menu.candidates().findIndex((each) => each.attributes("aria-expanded") === "true");
    }

    it.each([
      { title: "乗せてとどまると開く", visits: [{ index: 1, stay: 200 }], opened: 1 },
      { title: "通り過ぎるだけでは開かない", visits: [{ index: 1, stay: 50 }], opened: -1 },
      { title: "開いた後にほかの候補を通り過ぎても開いたまま", visits: [{ index: 1, stay: 200 }, { index: 2, stay: 50 }], opened: 1 },
      { title: "開いた後にほかの組にとどまると、そちらを開く", visits: [{ index: 1, stay: 200 }, { index: 2, stay: 200 }], opened: 2 },
      { title: "開いた後にサブメニューのない候補にとどまると閉じる", visits: [{ index: 1, stay: 200 }, { index: 0, stay: 200 }], opened: -1 },
    ])("$title", async ({ visits, opened }) => {
      expect(await hover("mouse", visits)).toBe(opened);
    });

    it("止まっているマウスの下に一覧が開いただけでは、サブメニューを開かない", async () => {
      const { input, candidates, submenu } = mountMenu();
      await input.trigger("click");
      await candidates()[1]!.trigger("pointerenter", { pointerType: "mouse" });
      await vi.advanceTimersByTimeAsync(200);
      expect(submenu()).toHaveLength(0);
    });

    it("マウスで選んだ候補は、見える所までスクロールしない", async () => {
      const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockReturnValue();
      expect(await hover("mouse", [{ index: 1, stay: 200 }])).toBe(1);
      expect(scroll).not.toHaveBeenCalled();
    });

    it("指で触れただけでは開かない", async () => {
      expect(await hover("touch", [{ index: 1, stay: 200 }])).toBe(-1);
    });
  });
});
