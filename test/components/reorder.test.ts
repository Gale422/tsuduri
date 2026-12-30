import { mount } from "@vue/test-utils";
import { defineComponent, h, useTemplateRef } from "vue";
import { expect, it, onTestFinished, vi } from "vitest";
import { useDocked } from "../../src/components/docked";
import { useReorder } from "../../src/components/reorder";
import { grab, moveOver } from "../dragging";

/** 行が 1 つと、スクロールする間も下に残る要素のある、縦にスクロールする要素。takesRow が真なら、下に残る要素も行を置く場所にする */
const Rows = defineComponent(
  ({ takesRow }: { takesRow: boolean }) => {
    const { row, handle } = useReorder(() => {});
    useDocked(useTemplateRef<HTMLElement>("bar"));
    return () =>
      h("div", { style: { overflowY: "auto" } }, [
        h("p", row(0), h("button", handle(0))),
        h("footer", { ref: "bar", ...(takesRow && row(1)) }),
      ]);
  },
  { props: ["takesRow"] },
);

it.each([
  { title: "行を置く場所が下の端に重なっている", takesRow: true, bar: [600, 1000], y: 800, moves: 0 },
  { title: "行を置かない要素が下の端に重なっている", takesRow: false, bar: [600, 1000], y: 800, moves: 1 },
  { title: "行を置く場所が下の端に届いていない", takesRow: true, bar: [-100, 300], y: 0, moves: -1 },
] as const)(
  "下に残る要素の上へドラッグした時に、後ろの画面をスクロールする向き：$title",
  async ({ takesRow, bar, y, moves }) => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    onTestFinished(() => void vi.useRealTimers());
    const wrapper = mount(Rows, { attachTo: document.body, props: { takesRow } });
    const [scroller, footer] = [wrapper.element as HTMLElement, wrapper.get("footer")];
    vi.spyOn(scroller, "scrollHeight", "get").mockReturnValue(3000);
    vi.spyOn(scroller, "clientHeight", "get").mockReturnValue(1000);
    scroller.scrollTop = 500;
    let scrolled = 0;
    scroller.scrollBy = (options) => void (scrolled += (options as ScrollToOptions).top!);
    const place = (element: Element, [top, bottom]: readonly [number, number]) =>
      vi
        .spyOn(element, "getBoundingClientRect")
        .mockReturnValue(new DOMRect(0, top, 100, bottom - top));
    place(scroller, [0, 1000]);
    place(footer.element, bar);

    const handle = wrapper.get("button");
    await grab(handle);
    await moveOver(handle, footer, { clientY: y });
    vi.advanceTimersByTime(1000);
    expect(Math.sign(scrolled)).toBe(moves);
  },
);
