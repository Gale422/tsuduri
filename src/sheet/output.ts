import { encoded, entriesOf } from "../common/entries";
import type { EntryValue } from "../common/entries";
import { siteName } from "../common/page-title";
import type { Field } from "../common/reader";
import type { CommonContent } from "./content";
import type { PaletteParts } from "./palette";
import { shownStatusesOf } from "./unit";
import type { UnitStatus } from "./unit";
import { isListed } from "./visibility";
import type { Visibility } from "./visibility";

/** シートの中身から計算して出力に使うもの */
export interface Calculated extends PaletteParts {
  /** 出力の JSON に、シートの中身と並べて書く値 */
  values: EntryValue;
  /** コマに必ず出すステータスの名前から引く、ステータスの値 */
  statuses: Readonly<Record<string, string>>;
}

/** コマに書く、キャラクターの紹介 */
export interface Introduction {
  /** 項目の名前と値。値のない項目は空の文字列 */
  items: UnitStatus[];
  /** 項目の名前を付けずに値を並べた行 */
  lines: string[];
  /** 複数行のメモ */
  note: string;
}

/** 出力に要る、ゲームごとの処理 */
export interface SheetOutput<Content extends CommonContent> {
  readContent: Field<Content>;
  calculate(content: Content): Calculated;
  introductionOf(content: Content): Introduction;
  /** シートのテキスト形式の文 */
  textOf(content: Content): string;
}

/** 出力するシート。game はゲームの略した名前 */
export interface OutputSheet<Content extends CommonContent> {
  game: string;
  playerName: string;
  visibility: Visibility;
  content: Content;
}

/** シートを出力の JSON にする */
export function sheetJsonOf<Content extends CommonContent>(
  { readContent, calculate }: SheetOutput<Content>,
  { game, playerName, visibility, content }: OutputSheet<Content>,
): Record<string, unknown> {
  const { values, statuses } = calculate(content);
  const about = {
    site: siteName,
    game,
    result: "OK",
    playerName,
    forbidden: visibility.secrecy,
    hide: !isListed(visibility.listing),
  };
  return {
    ...Object.fromEntries([
      ...entriesOf("", about),
      ...readContent.toEntries(content, ""),
      ...entriesOf("", values),
    ]),
    unitStatus: shownStatusesOf(content.unit, statuses).map(({ label, value }) => ({
      [encoded(label)]: encoded(value),
    })),
  };
}
