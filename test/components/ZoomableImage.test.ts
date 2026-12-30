import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import ZoomableImage from "../../src/components/ZoomableImage.vue";

const open = (url: string) => mount(ZoomableImage, { props: { url, alt: "絵" } });

it("押すと全体を大きく出し、もう一度押すと閉じる", () => {
  const page = open("/x");
  expect(page.findAll("img").map((image) => image.attributes("src"))).toEqual(["/x", "/x"]);
  const [framed, whole] = page.findAll("button");
  expect(framed!.attributes("popovertarget")).toBe(whole!.attributes("id"));
  expect(whole!.attributes()).toMatchObject({
    popover: "",
    popovertarget: whole!.attributes("id"),
    popovertargetaction: "hide",
  });
});

it("画像がなければ、押せない空の枠を出す", () => {
  const page = open("");
  expect(page.findAll(".image-frame")).toHaveLength(1);
  expect(page.find("img, button").exists()).toBe(false);
});
