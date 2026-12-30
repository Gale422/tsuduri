import { flushPromises } from "@vue/test-utils";
import { beforeEach, expect, it, vi } from "vitest";
import { emptySession, newSheet } from "../../../src/kamigakari/sheet";
import { sentSheetOf } from "../../requests";
import { openPage } from "./page";
import type { Page } from "./page";

const opened = { ...newSheet(), name: "開いた名", memo: "開いたメモ", freeHistory: "開いた履歴" };
const latest = {
  ...newSheet(),
  name: "最新の名",
  memo: "最新のメモ",
  freeHistory: "最新の履歴",
  sessions: [{ ...emptySession(), title: "最新の話" }],
};
const visibility = { secrecy: "all", listing: "" } as const;
const saved = { id: "aB3xY9", content: opened, visibility };

let sent: ReturnType<typeof sentSheetOf>[];
beforeEach(() => {
  sent = [];
  vi.spyOn(window, "fetch").mockImplementation(async (path, options) => {
    if (options?.method !== "PUT") {
      expect(path).toBe("/api/kamigakari/aB3xY9");
      return Response.json({ content: latest });
    }
    sent.push(sentSheetOf(options));
    return new Response(null, { status: 204 });
  });
});

const buttons = {
  最新のメモを適用する: { memo: latest.memo },
  "最新の履歴（自由記入）を適用する": { freeHistory: latest.freeHistory },
  最新のセッション履歴を適用する: { sessions: latest.sessions },
};
const shown = ({ page }: Page) =>
  page.findAll("button").map((button) => button.text()).filter((text) => text.startsWith("最新の"));

it("最新の版の値を写すボタンは、最新の版でない中身を編集している間だけ出す", () => {
  expect(shown(openPage(saved))).toEqual([]);
  expect(shown(openPage({ ...saved, source: [] }))).toEqual(Object.keys(buttons));
});

it.each(Object.entries(buttons))("「%s」は、その欄だけを最新の版の値に替える", async (button, applied) => {
  const { press, save } = openPage({ ...saved, source: [] });
  await press(button);
  await flushPromises();
  await save();
  expect(sent).toEqual([{ content: { ...opened, ...applied }, visibility }]);
});
