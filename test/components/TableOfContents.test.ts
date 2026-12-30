import { mount } from "@vue/test-utils";
import { expect, it, vi } from "vitest";
import TableOfContents from "../../src/components/TableOfContents.vue";

/** 高さ 100 の枠の中に、上から 0、100、250 の位置で始まって 300 で終わる 3 つのセクションを並べて、目次を開く */
function open() {
  const starts = { first: 0, second: 100, third: 250 };
  const scroller = document.createElement("div");
  Object.defineProperties(scroller, { clientHeight: { value: 100 }, scrollHeight: { value: 300 } });
  const sections = Object.entries(starts).map(([id, start]) => {
    const section = document.createElement("section");
    section.id = id;
    section.getBoundingClientRect = () => new DOMRect(0, start - scroller.scrollTop, 100, 10);
    return section;
  });
  scroller.append(...sections);
  document.body.replaceChildren(scroller);
  const titles = { first: "一", second: "二", third: "三" };
  return { scroller, sections, wrapper: mount(TableOfContents, { props: { titles, scroller } }) };
}

it.each([
  { scrollTop: 0, title: "一" },
  { scrollTop: 90, title: "一" },
  { scrollTop: 91, title: "二" },
  { scrollTop: 197, title: "二" },
  { scrollTop: 198, title: "三" },
])("$scrollTop までスクロールすると「$title」を強調する", async ({ scrollTop, title }) => {
  const { scroller, wrapper } = open();
  scroller.scrollTop = scrollTop;
  scroller.dispatchEvent(new Event("scroll"));
  await wrapper.vm.$nextTick();
  expect(wrapper.findAll('[aria-current="true"]').map((link) => link.text())).toEqual([title]);
});

it("押したセクションまで移動する", async () => {
  const { sections, wrapper } = open();
  const moves = sections.map((section) => {
    section.animate = vi.fn();
    return (section.scrollIntoView = vi.fn());
  });
  await wrapper.findAll("a")[1]!.trigger("click");
  expect(moves.map(({ mock }) => mock.calls.length)).toEqual([0, 1, 0]);
});
