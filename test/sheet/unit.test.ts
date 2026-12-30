import { expect, it } from "vitest";
import { firstColorOf } from "../../src/sheet/unit";

it.each([
  { text: "", color: "" },
  { text: "#336699", color: "#336699" },
  { text: "#AABBCC,#112233", color: "#AABBCC" },
  { text: "336699", color: undefined },
  { text: "#369", color: undefined },
  { text: "青,#336699", color: undefined },
])("発言者色「$text」の先頭の色は $color", ({ text, color }) => {
  expect(firstColorOf(text)).toBe(color);
});
