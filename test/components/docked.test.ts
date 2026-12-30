import { mount } from "@vue/test-utils";
import { defineComponent, h, useTemplateRef } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import { provideDockedHeight, useDocked } from "../../src/components/docked";

afterEach(() => vi.unstubAllGlobals());

it("下の端に残る要素の高さが変わるたびに、囲む部品へ知らせる", async () => {
  let resize = () => {};
  const observed: Element[] = [];
  const disconnect = vi.fn<() => void>();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe = (element: Element) => observed.push(element);
      disconnect = disconnect;
    },
  );
  const Docked = defineComponent(() => {
    useDocked(useTemplateRef<HTMLElement>("bar"));
    return () => h("p", { ref: "bar" });
  });
  const wrapper = mount(
    defineComponent(() => {
      const height = provideDockedHeight();
      return () => h("div", { title: `${height.value}` }, h(Docked));
    }),
  );
  const bar = wrapper.get("p").element;
  const heights = [wrapper.attributes("title")];
  for (const height of [46, 364]) {
    vi.spyOn(bar, "offsetHeight", "get").mockReturnValue(height);
    resize();
    await wrapper.vm.$nextTick();
    heights.push(wrapper.attributes("title"));
  }
  expect([observed, heights]).toEqual([[bar], ["0", "46", "364"]]);
  wrapper.unmount();
  expect(disconnect).toHaveBeenCalledOnce();
});
