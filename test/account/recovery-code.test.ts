import { expect, it } from "vitest";
import { spacedCode, tidiedCode } from "../../src/account/recovery-code";

const code = "ABCDEFGHJKLMNPQR";

it("4 文字ずつ「-」で区切る", () => {
  expect(spacedCode(code)).toBe("ABCD-EFGH-JKLM-NPQR");
});

it.each([
  code,
  "ABCD-EFGH-JKLM-NPQR",
  "abcd efgh　jklm\tnpqr",
  "ABCDーEFGH‐JKLM–NPQR\n",
])("「%s」と書いても同じ番号として読む", (text) => {
  expect(tidiedCode(text)).toBe(code);
});
