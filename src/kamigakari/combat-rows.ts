import { numberOf } from "../common/number-field-value";
import type { CombatValues, SheetContent } from "./sheet";
import { isCheckName, isModifierName } from "./terms";
import type { CombatName } from "./terms";
import type { Totals } from "./totals";

/** 戦闘値と総計を計算する表の行 */
export interface CombatRowData {
  head: string;
  caption?: string;
  /** 合計の行に付ける class */
  kind?: string;
  /** シートに入力する修正と、入力欄の読み上げの名前。計算した値の行にはない */
  extra?: { label: string; values: CombatValues };
  /** 項目に出す値。装備中の武器の種別で値が分かれる時は、weapon に種別を表す語が入る */
  cellsOf(name: CombatName): { weapon?: string; value: string | number }[];
}

/** 戦闘値と総計を計算する表の行を、上から順に並べる */
export function combatRowsOf(sheet: SheetContent, { combat, dice }: Totals): CombatRowData[] {
  const extraRow = (head: string, label: string, values: CombatValues, caption?: string) => ({
    head,
    caption,
    extra: { label, values },
    cellsOf: (name: CombatName) => [{ value: numberOf(values[name]) }],
  });
  return [
    {
      head: "能力値",
      caption: "主能力値と副能力値",
      cellsOf: (name) => (isModifierName(name) ? [{ value: combat[name].ability }] : []),
    },
    {
      head: "＋ 戦闘修正",
      caption: "メイン称号",
      cellsOf: (name) =>
        isModifierName(name) ? [{ value: numberOf(sheet.mainTitle.modifiers[name]) }] : [],
    },
    extraRow("＋ タレント他", "戦闘値のタレント他", sheet.battleExtra, "常時のタレントなど"),
    { head: "＝ 戦闘値", kind: "sum", cellsOf: (name) => [{ value: combat[name].battle }] },
    {
      head: "＋ 装備品",
      caption: "総計に使うものだけ",
      cellsOf: (name) => combat[name].totals.map(({ weapon, gear }) => ({ weapon, value: gear })),
    },
    extraRow("＋ その他修正", "総計のその他修正", sheet.totalExtra),
    {
      head: "＝ 総計",
      kind: "sum total",
      cellsOf: (name) =>
        combat[name].totals.map(({ weapon, withoutBattle, value }) => ({
          weapon: `${weapon}${withoutBattle ? "※" : ""}`,
          value,
        })),
    },
    {
      head: "ダイス数",
      caption: "「能力値」のダイス数",
      cellsOf: (name) => (isCheckName(name) ? [{ value: `${dice[name]}D` }] : []),
    },
  ];
}
