import { expect, it } from "vitest";
import { emptyItemEffect, newSheet, readSheet } from "../../src/kamigakari/sheet";
import type { ItemEffect } from "../../src/kamigakari/sheet";
import { totalsOf } from "../../src/kamigakari/totals";

it("制限の欄がない追加効果は、制限を空にして読む", () => {
  const effect: ItemEffect = {
    ...emptyItemEffect(),
    name: "守",
    price: 300,
    bonuses: [{ target: "装甲", value: 2 }],
  };
  const sheet = newSheet();
  sheet.armors[0]!.effects = [effect, effect];
  const { limit, ...old } = effect;
  const read = readSheet({
    ...sheet,
    armors: [{ ...sheet.armors[0]!, effects: [old, old] }],
  });
  expect([limit, read]).toEqual(["", sheet]);
  expect(totalsOf(read).combat.装甲.totals[0]!.value).toBe(4);
});
