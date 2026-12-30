import { mount } from "@vue/test-utils";
import { defineComponent, h, withDirectives } from "vue";
import { expect, it, vi } from "vitest";
import { vModal } from "../../src/components/modal";

/** open の間だけ窓を出す部品 */
const Page = defineComponent(
  (props: { open: boolean }) => () =>
    h("main", props.open ? [withDirectives(h("dialog"), [[vModal]])] : []),
  { props: ["open"] },
);

it("画面に加わった時に開いて、外れる前に、画面にあるまま閉じる", async () => {
  const states: unknown[] = [];
  const record = (name: string) =>
    function (this: HTMLDialogElement) {
      states.push([name, this.isConnected]);
    };
  vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(record("開く"));
  vi.spyOn(HTMLDialogElement.prototype, "close").mockImplementation(record("閉じる"));
  const page = mount(Page, { attachTo: document.body, props: { open: true } });
  expect(states).toEqual([["開く", true]]);
  await page.setProps({ open: false });
  expect(states).toEqual([["開く", true], ["閉じる", true]]);
});
