import { mount } from "@vue/test-utils";
import { beforeEach, expect, it, vi } from "vitest";
import ImageBox from "../../src/sheet/ImageBox.vue";
import { replaceCanvas, setNaturalSize } from "../canvas";

let drawImage: ReturnType<typeof replaceCanvas>["drawImage"];
beforeEach(() => {
  URL.createObjectURL = () => "blob:picked";
  URL.revokeObjectURL = () => {};
  ({ drawImage } = replaceCanvas());
  vi.spyOn(window, "alert").mockReturnValue();
});

/** 付けた画像が image のセクションを開く */
function open(image = "") {
  const page = mount(ImageBox, {
    props: {
      id: "image",
      title: "画像",
      modelValue: image,
      "onUpdate:modelValue": (modelValue: string) => page.setProps({ modelValue }),
    },
  });
  const dialog = () => page.find("dialog");
  return {
    page,
    dialog,
    press: (name: string) =>
      page.findAll("button").find((button) => button.text() === name)!.trigger("click"),
    /** ファイルを選ぶ */
    async pick(type = "image/png") {
      const input = page.get('input[type="file"]');
      Object.defineProperty(input.element, "files", {
        value: [new File(["絵"], "絵", { type })],
        configurable: true,
      });
      await input.trigger("change");
    },
    /** 付けた画像の値と、枠に出している画像の URL と、窓が開いているか。空の枠なら URL は空の文字列 */
    state: () => [
      page.props("modelValue"),
      page.get(".image-frame").element.querySelector("img")?.getAttribute("src") ?? "",
      dialog().exists(),
    ],
  };
}

it.each(["image/jpeg", "image/png", "image/gif", "image/webp"])("%s の画像を選ぶと、残す範囲を選ぶ窓を開く", async (type) => {
  const { dialog, pick } = open();
  await pick(type);
  expect([dialog().exists(), vi.mocked(window.alert).mock.calls]).toEqual([true, []]);
});

it("選んだ画像の残す範囲を、長い辺 1,000 ピクセルまでに縮めて付けて、外せる", async () => {
  const { dialog, pick, press, state } = open();
  expect(state()).toEqual(["", "", false]);
  await pick();
  const image = dialog().get<HTMLImageElement>("img");
  setNaturalSize(image.element, 1500, 2000);
  await image.trigger("load");
  await press("この範囲を残す");
  const attached = expect.stringMatching(/^data:image\/webp;base64,A+$/);
  expect(state()).toEqual([attached, attached, false]);
  expect(drawImage.mock.lastCall!.slice(1)).toEqual([0, 0, 1500, 2000, 0, 0, 750, 1000]);
  await press("画像を外す");
  expect(state()).toEqual(["", "", false]);
});

type Box = ReturnType<typeof open>;
const refusal = "付けられるのは JPG・PNG・GIF・WebP の画像です。";

it.each([
  { title: "残す範囲を選ばずに「やめる」を押す", close: ({ press }: Box) => press("やめる"), alerts: [] },
  {
    title: "残す範囲を選ばずに Esc で窓を閉じる",
    close: ({ dialog }: Box) => dialog().trigger("close"),
    alerts: [],
  },
  {
    title: "画像として読めないファイルを選ぶ",
    close: ({ dialog }: Box) => dialog().get("img").trigger("error"),
    alerts: [[refusal]],
  },
  { title: "決めた形式でないファイルを選ぶ", type: "image/svg+xml", alerts: [[refusal]] },
])("$title と、今の画像のままで、知らせるのは $alerts", async ({ type, close, alerts }) => {
  const box = open("/x");
  await box.pick(type);
  expect(box.dialog().exists()).toBe(close !== undefined);
  await close?.(box);
  expect(box.state()).toEqual(["/x", "/x", false]);
  expect(vi.mocked(window.alert).mock.calls).toEqual(alerts);
});
