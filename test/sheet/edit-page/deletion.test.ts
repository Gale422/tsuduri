import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asksOnLeaving } from "../../editing";
import { answerRequests, watchMoves } from "../../requests";
import { sampleSheet } from "../../sample-game/game";
import { openPage } from "./page";

const deletion = "DELETE /api/sample/aB3xY9";

let moves: string[];
beforeEach(() => {
  moves = watchMoves();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** 保存したシートを書き換えてから、確かめのチェックを checks 個入れて削除のボタンを押す */
async function remove(checks: number) {
  const { page, write } = openPage({ id: "aB3xY9", content: sampleSheet({ name: "名" }) });
  await write("ふりがな", "な");
  const section = page.get("#deletion");
  const boxes = section.findAll('input[type="checkbox"]');
  for (const box of boxes.slice(0, checks)) await box.setValue(true);
  section.get<HTMLButtonElement>('button[type="submit"]').element.click();
  await flushPromises();
  return section;
}

describe("シートの削除", () => {
  it.each([0, 1, 2])("確かめのチェックが %i 個だけなら、送らない", async (checks) => {
    const requests = answerRequests({});
    await remove(checks);
    expect(requests).toEqual([]);
    expect(moves).toEqual([]);
  });

  it("確かめのチェックを 3 つとも入れると削除して、変えた所があっても確認を出さずに一覧画面へ進む", async () => {
    const requests = answerRequests({});
    await remove(3);
    expect(requests).toEqual([{ to: deletion }]);
    expect(moves).toEqual(["/sample/"]);
    expect(asksOnLeaving()).toBe(false);
  });

  it("断られたら理由を出して、画面に残る", async () => {
    answerRequests({ [deletion]: () => new Response("断る理由", { status: 403 }) });
    const section = await remove(3);
    expect(section.get('[role="alert"]').text()).toBe("断る理由");
    expect(moves).toEqual([]);
    expect(asksOnLeaving()).toBe(true);
  });
});
