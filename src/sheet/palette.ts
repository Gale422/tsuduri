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

/** 複数行の文字のリンクを、その中の文字にする。書式を取り除く設定なら、ほかの書式の記号も除く */
const unitTextOf = ({ plainText }: UnitSettings, text: string): string =>
  text
    .split("\n")
    .map(plainText ? undecoratedLine : unlinkedLine)
    .join("\n");

/** コマの設定に従うプリセット。変数を使う設定でなければ、変数の名前を値に替える */
export function presetOf(unit: UnitSettings, { variables, preset }: PaletteParts): string {
  const text = unitTextOf(unit, preset);
  return unit.usesVariables
    ? text
    : variables.reduce(
        (replaced, { name, value }) => replaced.replaceAll(`{${name}}`, String(value)),
        text,
      );
}

/**
 * コマの設定に従って作る、チャットパレットの文。行と変数の定義の間は、空の行で区切る。
 * 変数は、全部を出力する設定でなければ、行の中で使っているものだけを付ける
 */
export function paletteTextOf(unit: UnitSettings, parts: PaletteParts): string {
  const { variables } = parts;
  const preset = presetOf(unit, parts);
  const manual = unitTextOf(unit, unit.palette);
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
