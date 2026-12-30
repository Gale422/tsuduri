import { expect, it } from "vitest";
import { contentForOthers } from "../../src/sheet/for-others";
import { sampleSheet } from "../sample-game/game";

const design = { ...sampleSheet().design, mainHue: 100 };
const content = sampleSheet({
  name: "名",
  kana: "な",
  tags: "印",
  design,
  speed: 3,
  memo: "前\n//隠す\n```\n//残す\n```",
});
const memo = "前\n（隠す）\n```\n//残す\n```";

it.each([
  { secrecy: "", shown: { ...content, memo } },
  { secrecy: "battle", shown: sampleSheet({ name: "名", design, memo }) },
  { secrecy: "all", shown: sampleSheet() },
] as const)("「$secrecy」のシートの中身から、ほかの人に見せる欄だけを残して、コメントアウトの行を替える", ({ secrecy, shown }) => {
  const replacements = { memo: (comment: string) => `（${comment.slice(2)}）` };
  expect(contentForOthers(content, sampleSheet(), secrecy, ["name", "memo"], replacements)).toEqual(shown);
});
