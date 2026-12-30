import { expect, it } from "vitest";
import { normalizedTags } from "../../src/sheet/tags";

it.each([
  { tags: "", expected: "" },
  { tags: "第一話 夜", expected: "第一話 夜" },
  { tags: "第一話　夜", expected: "第一話 夜" },
  { tags: "第一話  　\t夜", expected: "第一話 夜" },
  { tags: "０９ＡＺａｚ", expected: "09AZaz" },
  { tags: "＋－＊／．，＿", expected: "+-*/.,_" },
  { tags: "（夜）！", expected: "（夜）！" },
])("「$tags」は「$expected」にそろえる", ({ tags, expected }) => {
  expect(normalizedTags(tags)).toBe(expected);
});
