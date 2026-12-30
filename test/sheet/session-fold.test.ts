import { expect, it } from "vitest";
import { useSessionFold } from "../../src/sheet/session-fold";

it.each([
  { count: 0, folded: [] },
  { count: 7, folded: [1, 2, 3, 4, 5, 6, 7] },
  { count: 8, folded: [4, 5, 6, 7, 8] },
])("$count 回分のうち、初めは $folded を出す", ({ count, folded }) => {
  const sessions = Array.from({ length: count }, (_, index) => index + 1);
  const { isLong, isFolded, shown } = useSessionFold(sessions);
  const isShortened = folded.length < count;
  expect([shown.value, isLong, isFolded.value]).toEqual([folded, isShortened, isShortened]);
  isFolded.value = false;
  expect(shown.value).toEqual(sessions);
});
