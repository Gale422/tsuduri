import { expect, it } from "vitest";
import { versionsToThin } from "../../src/server/versions";

const minute = 60;
const day = 24 * 60 * minute;

it.each([
  { title: "1 日以内の版は残す", times: [0, 1, 2], now: day, thinned: [] },
  { title: "1 日を過ぎて次の版まで 15 分に満たない版は間引く", times: [0, 15 * minute - 1], now: 2 * day, thinned: [0] },
  { title: "次の版まで 60 分以上の版は残す", times: [0, 60 * minute], now: 2 * day, thinned: [] },
  { title: "次の版まで 15 分以上で、前に残した版がない版は残す", times: [0, 15 * minute], now: 2 * day, thinned: [] },
  {
    title: "次の版まで 15 分以上でも、前に残した版から 60 分に満たない版は間引く",
    times: [0, 20 * minute, 40 * minute, 60 * minute, 80 * minute],
    now: 2 * day,
    thinned: [20 * minute, 40 * minute],
  },
])("$title", ({ times, now, thinned }) => {
  const versions = times.map((savedAt) => ({ savedAt, name: "" }));
  expect(versionsToThin(versions, now).map(({ savedAt }) => savedAt)).toEqual(thinned);
});

it("名前を付けた版は残す", () => {
  const versions = [
    { savedAt: 0, name: "初めの姿" },
    { savedAt: 1, name: "" },
    { savedAt: 2, name: "" },
  ];
  expect(versionsToThin(versions, 2 * day)).toEqual([{ savedAt: 1, name: "" }]);
});
