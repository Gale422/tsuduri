import { valuesOf } from "../common/choice";
import type { Choice } from "../common/choice";
import { fields, flag, listOf, oneOf, text, words } from "../common/reader";

/** 手動パレットの配置。exchange はプリセットと入れ替え、begin はプリセットの手前、end はプリセットの直後 */
type PalettePlace = "exchange" | "begin" | "end";

/** 手動パレットの配置の選択肢。選ぶ欄に並べる順に並ぶ */
export const palettePlaces: readonly Choice<PalettePlace>[] = [
  { value: "exchange", label: "プリセットと入れ替える" },
  { value: "begin", label: "プリセットの手前に挿入" },
  { value: "end", label: "プリセットの直後に挿入" },
];

/** コマに追加するステータス */
export interface UnitStatus {
  label: string;
  value: string;
}

/** コマの設定。hiddenStatuses は出力しないステータスの名前 */
export interface UnitSettings {
  displayName: string;
  color: string;
  hiddenStatuses: string[];
  statuses: UnitStatus[];
  palettePlace: PalettePlace;
  palette: string;
  outputsAllVariables: boolean;
  usesVariables: boolean;
  plainText: boolean;
}

const readStatus = fields<UnitStatus>({ label: text(), value: text() });

/** 空のステータスを作る */
export const emptyStatus = () => readStatus(undefined);

/** コマの設定を読む。初めの値は新しいシートの設定 */
export const readUnitSettings = fields<UnitSettings>(
  {
    displayName: text(),
    color: text(),
    hiddenStatuses: words(),
    statuses: listOf(readStatus, () => [emptyStatus(), emptyStatus(), emptyStatus()]),
    palettePlace: oneOf(valuesOf(palettePlaces), "exchange"),
    palette: text(),
    outputsAllVariables: flag(false),
    usesVariables: flag(false),
    plainText: flag(false),
  },
  {
    displayName: "namePlate",
    color: "nameColor",
    hiddenStatuses: "unitStatusNotOutput",
    statuses: "unitStatus",
    palettePlace: "paletteInsertType",
    palette: "chatPalette",
    outputsAllVariables: "chatPalettePropertiesAll",
    usesVariables: "paletteUseVar",
    plainText: "paletteRemoveTags",
  },
);

/** コマに出すステータス。必ず出すステータス fixed のうち出力するものと、追加したステータスのうちラベルのあるもの */
export function shownStatusesOf(
  { hiddenStatuses, statuses }: UnitSettings,
  fixed: Readonly<Record<string, string>>,
): UnitStatus[] {
  return [
    ...Object.entries(fixed)
      .filter(([label]) => !hiddenStatuses.includes(label))
      .map(([label, value]) => ({ label, value })),
    ...statuses.filter(({ label }) => label !== ""),
  ];
}

const isColor = (text: string) => /^#[0-9a-f]{6}$/i.test(text);

/** カンマで区切った文字。カンマの前と後ろの空白は除く */
const itemsIn = (text: string) => text.split(",").map((item) => item.trim());

/** カンマ区切りの文字のうち、「#」と 6 桁の形のカラーコード */
export const colorsOf = (text: string): string[] => itemsIn(text).filter(isColor);

/** カンマ区切りのカラーコードの先頭。空の文字列なら空の文字列、「#」と 6 桁の形でなければ undefined */
export function firstColorOf(text: string): string | undefined {
  const [color = ""] = itemsIn(text);
  return color === "" || isColor(color) ? color : undefined;
}
