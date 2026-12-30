import { adjusted, text } from "../common/reader";
import { readDesign } from "./design";
import type { SheetDesign } from "./design";
import { normalizedTags } from "./tags";
import { readUnitSettings } from "./unit";
import type { UnitSettings } from "./unit";

/** どのゲームのシートの中身も持つ項目 */
export interface CommonContent {
  /** データ形式の番号。前の番号の中身をそのままでは読めない変え方をした時に増やす */
  format: number;
  design: SheetDesign;
  tags: string;
  name: string;
  kana: string;
  epithet: string;
  unit: UnitSettings;
}

/** どのゲームのシートの中身も持つ項目を読む処理。データ形式の番号はゲームごとに違うので含めない */
export const commonContentReaders = {
  design: readDesign,
  tags: adjusted(text(), normalizedTags),
  name: text(),
  kana: text(),
  epithet: text(),
  unit: readUnitSettings,
};

/** どのゲームのシートの中身も持つ項目の、出力の JSON での名前 */
export const commonEntryNames = {
  format: "ver",
  design: "color",
  name: "characterName",
  kana: "characterNameRuby",
  epithet: "aka",
  unit: "",
};

/** シートを保存できない理由。保存できるなら undefined */
export function unsavableReasonOf({ name, epithet }: CommonContent): string | undefined {
  return name === "" && epithet === ""
    ? "キャラクター名か二つ名のいずれかを入力してください。"
    : undefined;
}
