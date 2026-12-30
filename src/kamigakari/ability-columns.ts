import { fieldColumn } from "../sheet/calculation";
import type { CalculationColumn } from "../sheet/calculation";
import type { SheetContent } from "./sheet";
import { attackBonusNamesOf, basicDice } from "./terms";
import type { AbilityName, AttackKind, DerivedName, MoveName } from "./terms";
import type { Totals } from "./totals";

/** 主能力値の表の列を左からまとめる見出し。span はまとめる列の数 */
export const abilityGroups = [
  { title: "主能力値", span: 5 },
  { title: "判定の達成値", span: 4 },
  { title: "ダイス数", span: 3 },
] as const;

/** 主能力値と判定の達成値とダイス数を計算する表の列 */
export function abilityColumnsOf(
  sheet: SheetContent,
  { abilities }: Totals,
): CalculationColumn<AbilityName>[] {
  return [
    fieldColumn("種族", "種族", sheet.race.abilities),
    { title: "作成時", kind: "plus", valueOf: (name) => abilities[name].creation },
    fieldColumn("タレント他", "主能力値のタレント他", sheet.abilityExtra, "plus"),
    { title: "成長", kind: "plus", valueOf: (name) => abilities[name].growth },
    { title: "主能力値", kind: "equals main", valueOf: (name) => abilities[name].value },
    fieldColumn("表の職業", "判定の表の職業", sheet.occupationExtra, "plus"),
    fieldColumn("タレント他", "判定のタレント他", sheet.checkExtra, "plus"),
    { title: "装備品", kind: "plus", valueOf: (name) => abilities[name].gear },
    { title: "判定", kind: "equals result", valueOf: (name) => abilities[name].check },
    { title: "基本", valueOf: () => basicDice },
    fieldColumn("修正", "ダイス数の修正", sheet.diceExtra, "plus"),
    { title: "ダイス数", kind: "equals result", valueOf: (name) => `${abilities[name].dice}D` },
  ];
}

/** 副能力値を計算する表の列 */
export function derivedColumnsOf(
  sheet: SheetContent,
  { derived }: Totals,
): CalculationColumn<DerivedName>[] {
  return [
    { title: "計算値", valueOf: (name) => derived[name].base },
    fieldColumn("タレント他", "副能力値のタレント他", sheet.derivedExtra, "plus"),
    { title: "副能力値", kind: "equals main", valueOf: (name) => derived[name].value },
  ];
}

/** 移動力を計算する表の列 */
export function moveColumnsOf(
  sheet: SheetContent,
  { moves }: Totals,
): CalculationColumn<MoveName>[] {
  return [
    { title: "計算値", valueOf: (name) => moves[name].base },
    { title: "装備品", kind: "plus", valueOf: (name) => moves[name].gear },
    fieldColumn("修正", "修正", sheet.moveExtra, "plus"),
    { title: "移動力", kind: "equals main", valueOf: (name) => `${moves[name].value}マス` },
  ];
}

/** 攻撃の距離と対象とランクの修正の表の見出し */
export const attackBonusTitle = "装備品の修正";

/** 「＋1」の形で書いた修正 */
const signed = (value: number) => (value < 0 ? `−${-value}` : `＋${value}`);

/** 攻撃の距離と対象とランクの修正の表の列 */
export function attackBonusColumnsOf({ attackBonuses }: Totals): CalculationColumn<AttackKind>[] {
  return [
    {
      title: "距離",
      valueOf: (kind) => `${signed(attackBonuses[attackBonusNamesOf[kind].range])}マス`,
    },
    {
      title: "対象",
      valueOf: (kind) => `${signed(attackBonuses[attackBonusNamesOf[kind].target])}体`,
    },
    { title: "ランク", valueOf: (kind) => signed(attackBonuses[attackBonusNamesOf[kind].rank]) },
  ];
}
