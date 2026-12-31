import type { EntryValue } from "../common/entries";
import { recordOf } from "../common/records";
import type { SheetOutput } from "../sheet/output";
import { introductionOf } from "./introduction";
import { fixedStatuses, paletteVariables, presetPalette, variableOf } from "./palette";
import { readSheet } from "./sheet";
import type { SheetContent } from "./sheet";
import { abilityNames, combatNames, derivedNames, moveNames } from "./terms";
import { sheetTextOf } from "./text";
import { totalsOf } from "./totals";
import type { Totals } from "./totals";

/** 出力の JSON に書く計算の値 */
function calculatedValues({ talentFrames }: SheetContent, totals: Totals): EntryValue {
  const { level, lifeMultiplier, abilities, derived, combat, dice, attacks, moves } = totals;
  const { gained, spent, rest } = totals.exp;
  return {
    level,
    lifeMultiplier,
    ability: recordOf(abilityNames, (name) => abilities[name].value),
    check: recordOf(abilityNames, (name) => abilities[name].check),
    dice: { ...recordOf(abilityNames, (name) => abilities[name].dice), ...dice },
    derived: recordOf(derivedNames, (name) => derived[name].value),
    battle: recordOf(combatNames, (name) => combat[name].battle),
    total: Object.fromEntries(
      combatNames
        .flatMap((name) => combat[name].totals)
        .map((total) => [variableOf(total), total.value]),
    ),
    move: recordOf(moveNames, (name) => moves[name].value),
    attackBonus: totals.attackBonuses,
    handItems: attacks.map(
      (attack) =>
        attack && {
          usedInTotals: attack.usedInTotals,
          check: attack.alone.check.value,
          damage: attack.alone.damage.value,
        },
    ),
    talentFrames: talentFrames.map(({ level, kind }) => ({ level, kind })),
    exp: { total: gained, used: spent, rest },
    history: { expTotal: gained, moneyTotal: totals.gold.sessions },
    money: { total: totals.gold.total },
  };
}

/** 神我狩のシートの出力に要る処理 */
export const sheetOutput: SheetOutput<SheetContent> = {
  readContent: readSheet,
  calculate(sheet) {
    const totals = totalsOf(sheet);
    return {
      values: calculatedValues(sheet, totals),
      statuses: fixedStatuses(sheet, totals),
      variables: paletteVariables(totals),
      preset: presetPalette(sheet, totals),
    };
  },
  introductionOf,
  textOf: sheetTextOf,
};
