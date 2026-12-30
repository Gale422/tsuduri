import { mount } from "@vue/test-utils";
import type { EditOpening } from "../../../src/sheet/edit-opening";
import { readVisibility } from "../../../src/sheet/visibility";
import { operationsOn } from "../../editing";
import EditPage from "../../sample-game/EditPage.vue";

/**
 * opening から始める、見本のゲームの入力画面を開く。
 * 足りないものは保存したシートのものとし、opening がなければ新しいシートを開く
 */
export function openPage(opening?: Partial<EditOpening>) {
  const page = mount(EditPage, {
    attachTo: document.body,
    props: {
      playerName: "遊ぶ人",
      id: "zZ9yX8",
      visibility: readVisibility(undefined),
      image: "",
      saved: opening !== undefined,
      ...opening,
    },
  });
  return { page, ...operationsOn(page) };
}

export type Page = ReturnType<typeof openPage>;
