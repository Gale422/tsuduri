import { mount } from "@vue/test-utils";
import { h, reactive } from "vue";
import { expect, it, onTestFinished, vi } from "vitest";
import EditableRows from "../../src/components/EditableRows.vue";
import IconButton from "../../src/components/IconButton.vue";
import { drag, drop, grab, moveOver } from "../dragging";

/** 文字 1 つを 1 行にした一覧を出す */
function mountRows(texts: string[], limit?: number) {
  const wrapper = mount(EditableRows<string>, {
    attachTo: document.body,
    props: { modelValue: reactive(texts), name: "品", blank: () => "", limit },
    slots: {
      default: ({ item, row, handle, copy, remove }) =>
        h("p", row, [item, ...[handle, copy, remove].map((button) => h(IconButton, button))]),
    },
  });
  return {
    lines: () => wrapper.findAll("p"),
    texts: () => wrapper.findAll("p").map((line) => line.text()),
    button: (label: string, index = 0) => wrapper.findAll(`[aria-label="${label}"]`)[index]!,
  };
}

it("追加すると空の行が最後に増える", async () => {
  const { button, texts } = mountRows(["一"]);
  await button("品を追加").trigger("click");
  expect(texts()).toEqual(["一", ""]);
});

it("複製すると同じ中身の行が最後に増える", async () => {
  const { button, texts } = mountRows(["一", "二"]);
  await button("複製").trigger("click");
  expect(texts()).toEqual(["一", "二", "一"]);
});

it("複製した行を書き換えても、元の行は変わらない", async () => {
  const rows = reactive([{ names: ["一"] }]);
  const page = mount(EditableRows<{ names: string[] }>, {
    props: { modelValue: rows, name: "品", blank: () => ({ names: [] }) },
    slots: { default: ({ copy }) => h(IconButton, copy) },
  });
  await page.get('[aria-label="複製"]').trigger("click");
  rows[1]!.names[0] = "二";
  expect(rows).toEqual([{ names: ["一"] }, { names: ["二"] }]);
});

it.each([
  { count: 1, adds: true },
  { count: 2, adds: false },
  { count: 3, adds: false },
])("行の数の上限が 2 で $count 行ある時に、追加と複製で増やせるかは $adds", ({ count, adds }) => {
  const { button } = mountRows(Array(count).fill("一"), 2);
  expect(button("品を追加") !== undefined).toBe(adds);
  expect(button("複製").attributes("disabled") === undefined).toBe(adds);
});

it.each([
  { text: "", answer: false, asked: 0, left: ["二"] },
  { text: "一", answer: false, asked: 1, left: ["一", "二"] },
  { text: "一", answer: true, asked: 1, left: ["二"] },
])(
  "「$text」の行を消す時は $asked 回確かめて $answer と答えると $left が残る",
  async ({ text, answer, asked, left }) => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(answer);
    const { button, texts } = mountRows([text, "二"]);
    await button("品を削除").trigger("click");
    expect([confirm.mock.calls.length, texts()]).toEqual([asked, left]);
  },
);

it.each([
  { from: 0, to: 2, result: ["二", "三", "一"] },
  { from: 2, to: 0, result: ["三", "一", "二"] },
  { from: 1, to: 1, result: ["一", "二", "三"] },
])("$from 番目の行を $to 番目の行へドラッグすると $result", async ({ from, to, result }) => {
  const { button, lines, texts } = mountRows(["一", "二", "三"]);
  await drag(button("ドラッグで並べ替え", from), lines()[to]!);
  expect(texts()).toEqual(result);
});

it("つかんだドラッグハンドルにフォーカスを移して、動かした後は動かした行のドラッグハンドルに移す", async () => {
  const { button, lines } = mountRows(["一", "二", "三"]);
  const handle = button("ドラッグで並べ替え", 0);
  await grab(handle);
  expect(document.activeElement).toBe(handle.element);
  await moveOver(handle, lines()[2]!);
  await drop(handle);
  await vi.waitFor(() =>
    expect(document.activeElement).toBe(button("ドラッグで並べ替え", 2).element),
  );
});

it.each(["同じ", "別の"])("ドラッグしている間は、2 本目の指が%s一覧で動いても並べ替えに使わない", async (place) => {
  const list = mountRows(["一", "二", "三"]);
  const other = place === "同じ" ? list : mountRows(["四", "五", "六"]);
  const before = other.texts();
  const first = list.button("ドラッグで並べ替え", 0);
  const second = other.button("ドラッグで並べ替え", 1);
  await grab(first);
  await moveOver(first, list.lines()[1]!);
  await grab(second, { pointerId: 2, isPrimary: false });
  await moveOver(second, other.lines()[2]!, { pointerId: 2 });
  await drop(second, { pointerId: 2 });
  expect(other.texts()).toEqual(before);
  await drop(first);
  expect(list.texts()).toEqual(["二", "一", "三"]);
});

it("主ボタンでないボタンでは、つかまない", async () => {
  const { button, lines, texts } = mountRows(["一", "二"]);
  const handle = button("ドラッグで並べ替え", 0);
  await handle.trigger("pointerdown", { button: 2, isPrimary: true, pointerId: 1 });
  await moveOver(handle, lines()[1]!);
  await drop(handle);
  expect(texts()).toEqual(["一", "二"]);
});

it("離したことが届かなかった時は、押さずに動かすとドラッグを終える", async () => {
  const { button, lines, texts } = mountRows(["一", "二", "三"]);
  const handle = button("ドラッグで並べ替え", 0);
  const isDragged = () => lines()[0]!.classes("is-dragged");
  await grab(handle);
  await moveOver(handle, lines()[1]!);
  const states = [isDragged()];
  await handle.trigger("pointermove", { buttons: 0, pointerId: 1 });
  states.push(isDragged());
  await drop(handle);
  expect([states, texts()]).toEqual([[true, false], ["一", "二", "三"]]);
});

it.each([1, 2])("離したことが届かなかった後でも、次に押した番号 %i のポインターでつかめる", async (pointerId) => {
  const { button, lines, texts } = mountRows(["一", "二", "三"]);
  await grab(button("ドラッグで並べ替え", 0));
  const handle = button("ドラッグで並べ替え", 1);
  await grab(handle, { pointerId });
  await moveOver(handle, lines()[2]!, { pointerId });
  await drop(handle, { pointerId });
  expect(texts()).toEqual(["一", "三", "二"]);
});

it("つかんでいる間は、矢印キーで動かさない", async () => {
  const { button, lines, texts } = mountRows(["一", "二", "三"]);
  const handle = button("ドラッグで並べ替え", 0);
  await grab(handle);
  await handle.trigger("keydown", { key: "ArrowDown" });
  expect(texts()).toEqual(["一", "二", "三"]);
  await moveOver(handle, lines()[2]!);
  await drop(handle);
  expect(texts()).toEqual(["二", "三", "一"]);
});

it("ドラッグしたまま端にとどまるとスクロールして、ポインターの下に来た行へ動かす", async () => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  onTestFinished(() => void vi.useRealTimers());
  const { button, lines, texts } = mountRows(["一", "二", "三"]);
  const scroller = lines()[0]!.element.parentElement!;
  scroller.style.overflowY = "auto";
  vi.spyOn(scroller, "scrollHeight", "get").mockReturnValue(300);
  vi.spyOn(scroller, "clientHeight", "get").mockReturnValue(100);
  vi.spyOn(scroller, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 100));
  scroller.scrollBy = () => (document.elementFromPoint = () => lines()[2]!.element);

  const handle = button("ドラッグで並べ替え", 0);
  await grab(handle, { clientY: 50 });
  await moveOver(handle, lines()[1]!, { clientY: 99 });
  vi.advanceTimersByTime(1000);
  await drop(handle);
  expect(texts()).toEqual(["二", "三", "一"]);
});

it.each([
  { key: "ArrowDown", from: 0, result: ["二", "一", "三"], focused: 1 },
  { key: "ArrowUp", from: 2, result: ["一", "三", "二"], focused: 1 },
  { key: "ArrowUp", from: 0, result: ["一", "二", "三"], focused: 0 },
  { key: "ArrowDown", from: 2, result: ["一", "二", "三"], focused: 2 },
])("$from 番目のドラッグハンドルで $key を押すと $result", async ({ key, from, result, focused }) => {
  const { button, texts } = mountRows(["一", "二", "三"]);
  const handle = (index: number) => button("ドラッグで並べ替え", index);
  (handle(from).element as HTMLElement).focus();
  await handle(from).trigger("keydown", { key });
  await vi.waitFor(() => expect(document.activeElement).toBe(handle(focused).element));
  expect(texts()).toEqual(result);
});
