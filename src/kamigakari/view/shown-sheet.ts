import { randomInteger } from "../../common/random";
import { copyOf, withoutBlanks } from "../../common/rows";
import {
  accessoryFieldsOf,
  armorFieldsOf,
  handItemFieldsOf,
  isFilled,
  isFilledEffect,
} from "../items";
import type { LabeledValue } from "../items";
import {
  changeLevel,
  emptyAcquiredTitle,
  emptyBelonging,
  emptyConnection,
  emptySession,
  emptyTalent,
} from "../sheet";
import type { Item, SheetContent } from "../sheet";

/** 入力がある装備品と、その中の入力がある追加効果だけを残す */
const filledItems = <T extends Item>(
  items: readonly T[],
  fieldsOf: (item: T) => LabeledValue[],
): T[] =>
  items
    .filter((item) => isFilled(item, fieldsOf(item)))
    .map((item) => ({ ...item, effects: item.effects.filter(isFilledEffect) }));

/** 閲覧画面に出す、数を増減できるもののうち、入力があるものだけを残した中身を作る */
export const filledSheet = (sheet: SheetContent): SheetContent => ({
  ...sheet,
  acquiredTitles: withoutBlanks(sheet.acquiredTitles, emptyAcquiredTitle),
  talentFrames: sheet.talentFrames
    .map((frame) => ({ ...frame, talents: withoutBlanks(frame.talents, emptyTalent) }))
    .filter(({ talents }) => talents.length > 0),
  handItems: filledItems(sheet.handItems, handItemFieldsOf),
  armors: filledItems(sheet.armors, armorFieldsOf),
  accessories: filledItems(sheet.accessories, accessoryFieldsOf),
  belongings: withoutBlanks(sheet.belongings, emptyBelonging),
  connections: withoutBlanks(sheet.connections, emptyConnection),
  sessions: withoutBlanks(sheet.sessions, emptySession),
});

/** 値を伏せて出すための中身を作る。並べて出すものの数は、sheet によらずにでたらめに決める */
export function maskedSheet(sheet: SheetContent): SheetContent {
  const masked = copyOf(sheet);
  changeLevel(masked, randomInteger(1, 3));
  masked.belongings = Array.from({ length: randomInteger(1, 3) }, emptyBelonging);
  masked.connections = Array.from({ length: randomInteger(1, 3) }, emptyConnection);
  masked.sessions = [];
  return masked;
}
