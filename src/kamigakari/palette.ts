import type { PaletteVariable } from "../sheet/palette";
import { isFilledEmotion } from "./sheet";
import type { SheetContent } from "./sheet";
import { abilityNames, checkNames, combatNames, isCheckName, moveNames } from "./terms";
import type { CombatTotal, Totals } from "./totals";

/** コマに必ず出すステータスの値 */
export function fixedStatuses(sheet: SheetContent, totals: Totals): Record<string, string> {
  return {
    生命力: `${totals.life}/${totals.life}`,
    霊紋: "22/22",
    感情: `${sheet.emotions.filter(isFilledEmotion).length}/${sheet.emotions.length}`,
    行動値: String(totals.initiative),
  };
}

/** 総計を指す変数の名前 */
export const variableOf = ({ name, weapon }: CombatTotal) => `${weapon}${name}`;

/** チャットパレットで使える変数 */
export function paletteVariables(totals: Totals): PaletteVariable[] {
  const { level, abilities, combat, dice, moves } = totals;
  return [
    { name: "世界干渉LV", value: level },
    ...abilityNames.map((name) => ({ name, value: abilities[name].value })),
    ...abilityNames.flatMap((name) => [
      { name: `${name}判定`, value: abilities[name].check },
      { name: `${name}判定ダイス`, value: abilities[name].dice },
    ]),
    ...combatNames.flatMap((name) => [
      ...combat[name].totals.map((total) => ({ name: variableOf(total), value: total.value })),
      ...(isCheckName(name) ? [{ name: `${name}ダイス`, value: dice[name] }] : []),
    ]),
    ...moveNames.map((name) => ({ name, value: moves[name].value })),
  ];
}

/** チャットパレットのプリセット。値の代わりに変数の名前を書く */
export function presetPalette(totals: Totals): string {
  const beatsOnTie = ["回避", "抵抗", "看破"];
  const noteOf = ({ weapon }: CombatTotal) => (weapon === "" ? "" : `（${weapon}）`);
  const damageLines = (name: "物D" | "魔D", label: string) =>
    totals.combat[name].totals.map(
      (total) => `C(*+{${variableOf(total)}}) ${label}${noteOf(total)}`,
    );
  return [
    ...abilityNames.map((name) => `{${name}判定ダイス}D6+{${name}判定}>=? 【${name}】判定`),
    ...checkNames.flatMap((name) => {
      const comparison = beatsOnTie.includes(name) ? ">?" : ">=?";
      return totals.combat[name].totals.map(
        (total) =>
          `{${name}ダイス}D6+{${variableOf(total)}}${comparison} 【${name}】判定${noteOf(total)}`,
      );
    }),
    ...damageLines("物D", "物理ダメージ"),
    ...damageLines("魔D", "魔法ダメージ"),
  ].join("\n");
}
