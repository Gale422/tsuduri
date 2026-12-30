import { expect, it, vi } from "vitest";
import { sheetJsonOf } from "../../../src/sheet/output";
import { sampleOutput, sampleSheet } from "../../sample-game/game";
import { openPage } from "./page";

it("「JSONデータを保存」で、書いている途中のシートの出力の JSON をファイルに保存する", async () => {
  const files: { name: string; blob: Blob }[] = [];
  let blob: Blob;
  URL.createObjectURL = (source) => {
    blob = source as Blob;
    return "blob:json";
  };
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    files.push({ name: this.download, blob });
  });

  const { choose, press, write } = openPage();
  await write("キャラクター名", "名");
  await choose("一覧への表示", "一覧には非表示");
  await press("JSONデータを保存");

  expect(files.map(({ name }) => name)).toEqual(["data.json"]);
  const reader = new FileReader();
  const read = vi.waitUntil(() => reader.result);
  reader.readAsText(files[0]!.blob);
  expect(JSON.parse((await read) as string)).toEqual(
    sheetJsonOf(sampleOutput, {
      game: "sample",
      playerName: "遊ぶ人",
      visibility: { secrecy: "", listing: "" },
      content: sampleSheet({ name: "名" }),
    }),
  );
});
