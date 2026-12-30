import { describe, expect, it } from "vitest";
import { shrunkImage } from "../../src/components/still-image";
import { replaceCanvas, setNaturalSize } from "../canvas";

const whole = { left: 0, top: 0, right: 1, bottom: 1 };
const limits = { side: 1000, bytes: 200_000 };

function imageOf(width: number, height: number) {
  const image = new Image();
  setNaturalSize(image, width, height);
  return image;
}

describe("寸法", () => {
  it.each([
    { title: "上限より大きい横長", size: [4000, 2000], area: whole, from: [0, 0, 4000, 2000], to: [1000, 500] },
    { title: "上限より大きい縦長", size: [1000, 4000], area: whole, from: [0, 0, 1000, 4000], to: [250, 1000] },
    { title: "上限より小さい画像", size: [300, 200], area: whole, from: [0, 0, 300, 200], to: [300, 200] },
    {
      title: "切り抜く範囲",
      size: [1000, 800],
      area: { left: 0.25, top: 0.5, right: 0.75, bottom: 1 },
      from: [250, 400, 500, 400],
      to: [500, 400],
    },
    {
      title: "大きさのない範囲",
      size: [1000, 800],
      area: { left: 0.5, top: 0.5, right: 0.5, bottom: 0.5 },
      from: [500, 400, 1, 1],
      to: [1, 1],
    },
  ])("$title は $to にする", ({ size: [width, height], area, from, to }) => {
    const { drawImage } = replaceCanvas();
    const image = imageOf(width!, height!);
    shrunkImage(image, area, limits, "image/png");
    expect(drawImage).toHaveBeenCalledExactlyOnceWith(image, ...from, 0, 0, ...to);
  });
});

it.each([
  { title: "上限に収まる", pixelBytes: 0.19, shrinks: false },
  { title: "上限を超える", pixelBytes: 0.3, shrinks: true },
  { title: "上限を大きく超える", pixelBytes: 4, shrinks: true },
])("容量が$title 画像は、縦横の比を保って上限に収める", ({ pixelBytes, shrinks }) => {
  const { drawImage } = replaceCanvas({ pixelBytes });
  const url = shrunkImage(imageOf(2000, 2000), whole, limits, "image/png");
  const [width, height] = drawImage.mock.lastCall!.slice(-2);
  expect(atob(url.split(",")[1]!).length).toBeLessThanOrEqual(200_000);
  expect(width < 1000).toBe(shrinks);
  expect(width).toBe(height);
});

describe("形式", () => {
  it.each([
    { writable: ["image/webp", "image/jpeg"], type: "image/jpeg", expected: "image/webp" },
    { writable: ["image/jpeg"], type: "image/jpeg", expected: "image/jpeg" },
    { writable: ["image/jpeg"], type: "image/png", expected: "image/png" },
    { writable: ["image/jpeg"], type: "image/gif", expected: "image/png" },
  ])("$writable を書けるブラウザで $type の画像は $expected にする", ({ writable, type, expected }) => {
    replaceCanvas({ writable });
    const url = shrunkImage(imageOf(10, 10), whole, limits, type);
    expect(url).toMatch(new RegExp(`^data:${expected};base64,`));
  });
});
