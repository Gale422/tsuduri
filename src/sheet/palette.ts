import { joinFilled } from "../common/text";
import { undecoratedLine, unlinkedLine } from "./formatting";
import type { UnitSettings } from "./unit";

/** チャットパレットの変数 */
export interface PaletteVariable {
  name: string;
  value: number;
}

/** シートの値から決まる、チャットパレットの材料。preset は、値の代わりに「{変数の名前}」を書いたもの */
export interface PaletteParts {
  variables: readonly PaletteVariable[];
  preset: string;
}

/** 変数の定義を 1 行に 1 つずつ書いた文字列 */
export function variableLines(variables: readonly PaletteVariable[]): string {
  return variables.map(({ name, value }) => `//${name}=${value}`).join("\n");
}

/** コマの設定に従うプリセット。変数を使う設定でなければ、変数の名前を値に替える */
export const presetOf = (
  { usesVariables }: UnitSettings,
  { variables, preset }: PaletteParts,
): string =>
  usesVariables
    ? preset
    : variables.reduce(
        (text, { name, value }) => text.replaceAll(`{${name}}`, String(value)),
        preset,
      );

/**
 * コマの設定に従って作る、チャットパレットの文。行と変数の定義の間は、空の行で区切る。
 * 変数は、全部を出力する設定でなければ、行の中で使っているものだけを付ける
 */
export function paletteTextOf(unit: UnitSettings, parts: PaletteParts): string {
  const { variables } = parts;
  const preset = presetOf(unit, parts);
  const manual = unit.palette
    .split("\n")
    .map(unit.plainText ? undecoratedLine : unlinkedLine)
    .join("\n");
  const placed = {
    exchange: [manual || preset],
    begin: [manual, preset],
    end: [preset, manual],
  }[unit.palettePlace];
  const lines = joinFilled(placed, "\n");
  const defined = unit.outputsAllVariables
    ? variables
    : variables.filter(({ name }) => lines.includes(`{${name}}`));
  return joinFilled([lines, variableLines(defined)], "\n\n");
}
