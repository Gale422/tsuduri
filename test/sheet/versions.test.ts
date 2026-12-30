import { expect, it } from "vitest";
import { savedAtOf, versionSearch } from "../../src/sheet/versions";

it.each([
  { savedAt: 1_800_000_000, log: "2027-01-15-17-00-00" },
  { savedAt: 1_798_729_199, log: "2026-12-31-23-59-59" },
  { savedAt: 1_798_729_200, log: "2027-01-01-00-00-00" },
])("$savedAt に保存した版を「?log=$log」で指す", ({ savedAt, log }) => {
  expect(versionSearch(savedAt)).toBe(`?log=${log}`);
  expect(savedAtOf(log)).toBe(savedAt);
});

it.each(["", "2027-01-15 17:00:00", "2027-02-30-17-00-00"])("「%s」は、版を保存した日時を表さない", (log) => {
  expect(savedAtOf(log)).toBeUndefined();
});
