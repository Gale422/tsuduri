import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEdgeScroll, scrollsVertically } from "../../src/components/edge-scroll";

beforeEach(() => {
  vi.spyOn(window, "getComputedStyle").mockReturnValue({ fontSize: "10px" } as CSSStyleDeclaration);
});

/** 画面での高さが top から bottom までの所にある要素 */
function elementOf([top, bottom]: readonly [number, number]) {
  const element = document.createElement("div");
  const box = new DOMRect(0, top, 100, bottom - top);
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(box);
  return element;
}

interface Scrolling {
  /** 画面での上の端と下の端の高さ */
  box?: readonly [number, number];
  /** 上に残る見出しの行の、画面での上の端と下の端の高さ */
  headings?: readonly [number, number];
  /** 下に残る要素の、画面での上の端と下の端の高さ */
  docked?: readonly [number, number];
  scrollTop?: number;
}

/** 高さが 1000 で中身が 3000 の、スクロールする要素。scrolled は、スクロールした長さ */
function scrollerOf({ box = [0, 1000], headings, docked, scrollTop = 500 }: Scrolling) {
  const element = elementOf(box);
  if (headings) element.appendChild(elementOf(headings)).className = "headings";
  if (docked) element.appendChild(elementOf(docked)).toggleAttribute("data-docked");
  vi.spyOn(element, "scrollHeight", "get").mockReturnValue(3000);
  vi.spyOn(element, "clientHeight", "get").mockReturnValue(1000);
  element.scrollTop = scrollTop;
  const scroller = { element, scrolled: 0 };
  element.scrollBy = (options) => void (scroller.scrolled += (options as ScrollToOptions).top!);
  return scroller;
}

/** scrollers の中の y に 220 ミリ秒とどまった後の、elapsed ミリ秒の間に、それぞれがスクロールする長さ */
function scrolledAt(y: number, scrollers: ReturnType<typeof scrollerOf>[], elapsed = 100) {
  const elements = scrollers.map(({ element }) => element);
  const scroll = createEdgeScroll();
  for (const now of [5000, 5210, 5220]) scroll(elements, y, now);
  for (const scroller of scrollers) scroller.scrolled = 0;
  scroll(elements, y, 5220 + elapsed);
  return scrollers.map(({ scrolled }) => scrolled);
}

describe("見えている範囲の端にとどまった時", () => {
  it.each([
    { y: 500, length: 0 },
    { y: 130, length: 0 },
    { y: 115, length: -30 },
    { y: 100, length: -60 },
    { y: 0, length: -60 },
    { y: -50, length: -60 },
    { y: 870, length: 0 },
    { y: 885, length: 30 },
    { y: 900, length: 60 },
    { y: 1050, length: 60 },
  ])("100 から 900 までが見えていれば、$y の高さでは 100 ミリ秒で $length だけスクロールする", ({ y, length }) => {
    const scroller = scrollerOf({ headings: [0, 100], docked: [900, 1000] });
    expect(scrolledAt(y, [scroller])).toEqual([length]);
  });

  it.each([
    { title: "何も重なっていない", scrolling: {}, top: 0, bottom: 1000 },
    { title: "見出しの行が上の端に残っている", scrolling: { headings: [0, 20] }, top: 20, bottom: 1000 },
    { title: "見出しの行が端より下にある", scrolling: { headings: [300, 320] }, top: 0, bottom: 1000 },
    { title: "見出しの行が端より上に出ている", scrolling: { headings: [-320, -300] }, top: 0, bottom: 1000 },
    { title: "下に残る要素が下の端に重なっている", scrolling: { docked: [700, 1000] }, top: 0, bottom: 700 },
    { title: "下に残る要素が端より上にある", scrolling: { docked: [300, 600] }, top: 0, bottom: 1000 },
    { title: "下に残る要素が端より下にある", scrolling: { docked: [1200, 1500] }, top: 0, bottom: 1000 },
  ] as const)("見えている範囲は、重なって残るものに隠れる所を除いた所：$title", ({ scrolling, top, bottom }) => {
    const lengths = [top + 30, top + 15, bottom - 15, bottom - 30].map((y) =>
      scrolledAt(y, [scrollerOf(scrolling)]).at(0),
    );
    expect(lengths).toEqual([0, -30, 30, 0]);
  });

  it("重なって残るものに全部が隠れていれば、スクロールしない", () => {
    const covered = () => scrollerOf({ headings: [0, 100], docked: [50, 1000] });
    expect([0, 75, 1000].flatMap((y) => scrolledAt(y, [covered()]))).toEqual([0, 0, 0]);
  });

  it("画面を描かない時間が続いた後も、100 ミリ秒の分だけスクロールする", () => {
    expect(scrolledAt(1000, [scrollerOf({})], 60000)).toEqual([60]);
  });
});

it.each([
  { title: "端に入ってすぐ", visits: [[1000, 1000], [1000, 1200]], moves: false },
  { title: "端にとどまった後", visits: [[1000, 1000], [1000, 1200], [1000, 1300]], moves: true },
  { title: "端を出て入り直してすぐ", visits: [[1000, 1000], [500, 1200], [1000, 1250], [1000, 1400]], moves: false },
  { title: "反対の端に移ってすぐ", visits: [[1000, 1000], [0, 1200], [0, 1400]], moves: false },
])("$titleにスクロールするかは $moves", ({ visits, moves }) => {
  const scroll = createEdgeScroll();
  const scroller = scrollerOf({});
  for (const [y, now] of visits) scroll([scroller.element], y!, now!);
  expect(scroller.scrolled !== 0).toBe(moves);
});

describe("スクロールする要素が重なっている時", () => {
  it.each([
    { title: "内側の端にあれば内側", y: 800, scrollTop: 500, lengths: [60, 0] },
    { title: "内側がその向きにもう動かなければ外側", y: 1000, scrollTop: 2000, lengths: [0, 60] },
    { title: "内側の端になくて外側の端にあれば外側", y: 0, scrollTop: 500, lengths: [0, -60] },
    { title: "どちらの端にもなければどちらも動かさない", y: 400, scrollTop: 500, lengths: [0, 0] },
  ])("$title", ({ y, scrollTop, lengths }) => {
    const inner = scrollerOf({ box: [-100, 800], scrollTop });
    expect(scrolledAt(y, [inner, scrollerOf({})])).toEqual(lengths);
  });

  it.each([
    { y: 0, scrollTop: 0 },
    { y: 1000, scrollTop: 2000 },
  ])("$y の端で、$scrollTop までスクロールし終えていれば動かさない", ({ y, scrollTop }) => {
    expect(scrolledAt(y, [scrollerOf({ scrollTop })])).toEqual([0]);
  });
});

it.each([
  { overflowY: "auto", content: 200, scrolls: true },
  { overflowY: "scroll", content: 200, scrolls: true },
  { overflowY: "auto", content: 100, scrolls: false },
  { overflowY: "visible", content: 200, scrolls: false },
  { overflowY: "hidden", content: 200, scrolls: false },
])("高さが 100 で中身が $content の、overflow-y が $overflowY の要素が縦にスクロールできるかは $scrolls", ({ overflowY, content, scrolls }) => {
  vi.mocked(getComputedStyle).mockReturnValue({ overflowY } as CSSStyleDeclaration);
  const element = document.createElement("div");
  vi.spyOn(element, "scrollHeight", "get").mockReturnValue(content);
  vi.spyOn(element, "clientHeight", "get").mockReturnValue(100);
  expect(scrollsVertically(element)).toBe(scrolls);
});
