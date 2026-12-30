import { mount } from "@vue/test-utils";
import { beforeEach, expect, it, vi } from "vitest";
import ImageCropper from "../../src/components/ImageCropper.vue";
import { replaceCanvas, setNaturalSize } from "../canvas";

let drawImage: ReturnType<typeof replaceCanvas>["drawImage"];
beforeEach(() => {
  URL.createObjectURL = () => "blob:picked";
  URL.revokeObjectURL = () => {};
  ({ drawImage } = replaceCanvas());
});

/** 幅と高さが 3 対 4 の枠で、width と height の大きさの画像の残す範囲を選ぶ窓を開く */
async function open([width, height]: readonly [number, number]) {
  const file = new File(["絵"], "絵", { type: "image/png" });
  const props = { file, ratio: 3 / 4, limits: { side: 1000, bytes: 200_000 } };
  const page = mount(ImageCropper, { props });
  const image = page.get("img");
  setNaturalSize(image.element, width, height);
  await image.trigger("load");
  return page;
}

type Page = Awaited<ReturnType<typeof open>>;

/**
 * 画面の (50, 50) から元の 10 分の 1 の大きさに出した画像の上で、held を (100, 100) でつかんで to で離す。
 * held は枠か、枠の角。つかんでいる間に、2 本目の指でも触れて動かして離す
 */
async function drag(page: Page, held: string, to: number[]) {
  const [image, frame] = [page.get("img").element, page.get(held)];
  const shown = new DOMRect(50, 50, image.naturalWidth / 10, image.naturalHeight / 10);
  vi.spyOn(image, "getBoundingClientRect").mockReturnValue(shown);
  Element.prototype.setPointerCapture = () => {};
  const at = ([clientX, clientY]: number[], pointerId = 1) => ({
    clientX,
    clientY,
    pointerId,
    isPrimary: pointerId === 1,
    button: 0,
  });
  const lose = (pointerId: number) =>
    frame.element.dispatchEvent(new PointerEvent("lostpointercapture", { pointerId, bubbles: true }));
  await frame.trigger("pointerdown", at([100, 100]));
  await frame.trigger("pointerdown", at([110, 110], 2));
  await frame.trigger("pointermove", at([120, 120], 2));
  lose(2);
  await frame.trigger("pointermove", at(to));
  lose(1);
  await frame.trigger("pointermove", at([130, 130]));
}

/** 画面に出ている枠の、元の画像での左と上と幅と高さ */
function shownArea(page: Page, [width, height]: readonly [number, number]) {
  // 上、右、下、左の順。右と同じ左、上と同じ下、上と同じ右は、後ろから省かれる
  const inset = page.get(".area").attributes("style")!.match(/[\d.]+(?=%)/g)!.map(Number);
  const [top = 0, right = top, bottom = top, left = right] = inset;
  return [left * width, top * height, (100 - right - left) * width, (100 - bottom - top) * height].map(
    (value) => Math.round(value / 100),
  );
}

const [tall, wide] = [[600, 1800], [2000, 800]] as const;
const frame = ".area";
/** 左上、右上、左下、右下の順で number 番目の角 */
const corner = (number: number) => `.area > :nth-child(${number})`;

it.each([
  { title: "縦長の画像で枠を動かさないと上寄り", size: tall, held: frame, to: [100, 100], area: [0, 200, 600, 800] },
  { title: "縦長の画像で枠を右下へ動かすと下だけ", size: tall, held: frame, to: [110, 130], area: [0, 500, 600, 800] },
  { title: "縦長の画像で枠を下の外へ動かすと下の端", size: tall, held: frame, to: [100, 999], area: [0, 1000, 600, 800] },
  { title: "横長の画像で枠を動かさないと中央", size: wide, held: frame, to: [100, 100], area: [700, 0, 600, 800] },
  { title: "横長の画像で枠を左上へ動かすと左だけ", size: wide, held: frame, to: [80, 90], area: [500, 0, 600, 800] },
  { title: "横長の画像で枠を左の外へ動かすと左の端", size: wide, held: frame, to: [0, 100], area: [0, 0, 600, 800] },
  { title: "左上の角を右下へ動かすと右下を留めて縮めた枠", size: tall, held: corner(1), to: [115, 120], area: [150, 400, 450, 600] },
  { title: "右上の角を左下へ動かすと左下を留めて縮めた枠", size: tall, held: corner(2), to: [85, 120], area: [0, 400, 450, 600] },
  { title: "左下の角を右上へ動かすと右上を留めて縮めた枠", size: tall, held: corner(3), to: [115, 80], area: [150, 200, 450, 600] },
  { title: "右下の角を左上へ動かすと左上を留めて縮めた枠", size: tall, held: corner(4), to: [85, 80], area: [0, 200, 450, 600] },
  { title: "右下の角を左へだけ動かすと動かした幅の半分を縮めた枠", size: tall, held: corner(4), to: [70, 100], area: [0, 200, 450, 600] },
  { title: "右下の角を左上の外へ動かすといちばん大きい枠の 10 分の 1", size: tall, held: corner(4), to: [-999, -999], area: [0, 200, 60, 80] },
  { title: "右下の角を画像の外へ動かすと画像に収まる大きさ", size: wide, held: corner(4), to: [999, 999], area: [700, 0, 600, 800] },
])("$title の範囲を残す", async ({ size, held, to, area }) => {
  const page = await open(size);
  await drag(page, held, to);
  expect(shownArea(page, size)).toEqual(area);
  await page.get(".actions button:last-child").trigger("click");
  expect(drawImage.mock.lastCall!.slice(1, 5).map((value: number) => Math.round(value))).toEqual(area);
  expect(page.emitted("crop")).toHaveLength(1);
});
