import type { CommonContent } from "./content";
import { plainText } from "./formatting";
import type { Calculated, Introduction } from "./output";
import { paletteTextOf } from "./palette";
import { replaceComments } from "./source-marks";
import { colorsOf, shownStatusesOf } from "./unit";
import type { UnitStatus } from "./unit";

/** オンラインセッションツールの盤面に置くコマ */
export interface Piece {
  name: string;
  /** コマの名前を表示名にした時の、キャラクター名。ほかの時は空の文字列 */
  characterName: string;
  kana: string;
  /** 元のシートの URL */
  url: string;
  introduction: Introduction;
  /** 発言の色のカラーコード */
  colors: string[];
  statuses: UnitStatus[];
  /** チャットパレットの変数 */
  variables: UnitStatus[];
  /** 変数の定義の行を除いた、チャットパレットの文 */
  palette: string;
}

/** チャットパレットの、数か数の式を変数に決める行 */
const definition = /^\/\/(.+?)=([-+*/\d]*)$/;

/** 数か「数/数」の値の、今の値と最大値。ほかの値なら undefined */
export function amountsOf(value: string): { value: number; max?: number } | undefined {
  const [, current, max] = /^(\d+)(?:\/(\d+))?$/.exec(value) ?? [];
  if (current === undefined) return undefined;
  return { value: Number(current), ...(max !== undefined && { max: Number(max) }) };
}

/**
 * シートの中身と、それから計算したものと、キャラクターの紹介からコマを作る。url は元のシートの URL。
 * 紹介のメモからは、コメントアウトの行の文字を消す
 */
export function pieceOf(
  content: CommonContent,
  calculated: Calculated,
  introduction: Introduction,
  url: string,
): Piece {
  const { unit } = content;
  const displayName = plainText(unit.displayName);
  const characterName = plainText(content.name);
  const lines = paletteTextOf(unit, calculated).split("\n");
  return {
    name: displayName || characterName || plainText(content.epithet),
    characterName: displayName && characterName,
    kana: plainText(content.kana),
    url,
    introduction: { ...introduction, note: replaceComments(introduction.note, () => "") },
    colors: colorsOf(unit.color),
    statuses: shownStatusesOf(unit, calculated.statuses),
    variables: lines.flatMap((line) => {
      const [, label, value = ""] = definition.exec(line) ?? [];
      return label === undefined ? [] : [{ label, value }];
    }),
    palette: lines
      .filter((line) => !definition.test(line))
      .join("\n")
      .trimEnd(),
  };
}
