import { describe, expect, it } from "vitest";
import { sheetJsonOf } from "../../src/sheet/output";
import type { Visibility } from "../../src/sheet/visibility";
import { sampleOutput, sampleSheet } from "../sample-game/game";
import type { SampleContent } from "../sample-game/game";

const jsonOf = (
  content: Partial<SampleContent> = {},
  visibility: Visibility = { secrecy: "", listing: "1" },
) =>
  sheetJsonOf(sampleOutput, {
    game: "sample",
    playerName: "遊<ぶ>人",
    visibility,
    content: sampleSheet(content),
  });

describe("シートの出力の JSON", () => {
  it("サイトとゲームとプレイヤー名と、シートの中身と、計算の値を並べて書く", () => {
    expect(jsonOf({ name: "名", speed: 4, memo: "一\n二" })).toMatchObject({
      site: "tsuduri",
      game: "sample",
      ver: "1",
      result: "OK",
      playerName: "遊&lt;ぶ&gt;人",
      characterName: "名",
      speed: "4",
      memo: "一&lt;br&gt;二",
      totalSpeed: "4",
    });
  });

  it.each([
    { visibility: { secrecy: "", listing: "1" }, forbidden: undefined, hide: undefined },
    { visibility: { secrecy: "battle", listing: "" }, forbidden: "battle", hide: "1" },
    { visibility: { secrecy: "all", listing: "1" }, forbidden: "all", hide: undefined },
  ] as const)("閲覧可否設定 $visibility は、ゆとシートと同じ値にする", ({ visibility, forbidden, hide }) => {
    const json = jsonOf({}, visibility);
    expect([json.forbidden, json.hide]).toEqual([forbidden, hide]);
  });

  it("コマのステータスは、出力するものだけを、文字参照で書いて並べる", () => {
    const unit = {
      ...sampleSheet().unit,
      hiddenStatuses: ["体"],
      statuses: [
        { label: "<盾>", value: "1/2" },
        { label: "", value: "ラベルなし" },
        { label: "値なし", value: "" },
      ],
    };
    expect(jsonOf({ speed: 4, unit }).unitStatus).toEqual([
      { 速さ: "4" },
      { "&lt;盾&gt;": "1/2" },
      { 値なし: "" },
    ]);
  });
});
