import { shortened } from "../common/text";
import { plainText } from "../sheet/formatting";
import type { CommonListValues } from "../sheet/list";
import { commonListValuesOf, listText } from "../sheet/list-values";
import { ageLabelOf, genderSymbolOf } from "../sheet/profile";
import type { SheetContent } from "./sheet";
import { titleNamesOf } from "./title-names";
import { totalsOf } from "./totals";

/** 神我狩の一覧の行のうち、シートの中身から決まる値 */
export interface ListValues extends CommonListValues {
  年齢: string;
  性別: ReturnType<typeof genderSymbolOf>;
  race: string;
  level: number;
  /** セッション履歴の経験値の取得総計 */
  exp: number;
  /** 書いた称号の名前 */
  titles: string[];
  /** 最後に参加したセッションのタイトル */
  session: string;
}

/** シートの中身から決まる、一覧の行の値 */
export function listValuesOf(sheet: SheetContent): ListValues {
  const { level, exp } = totalsOf(sheet);
  return {
    ...commonListValuesOf(sheet),
    年齢: shortened(ageLabelOf(plainText(sheet.profile.年齢)), 20),
    性別: genderSymbolOf(plainText(sheet.profile.性別)),
    race: listText(sheet.race.name, 30),
    level,
    exp: exp.gained,
    titles: titleNamesOf(sheet).map((name) => shortened(name, 20)),
    session: listText(sheet.sessions.findLast(({ gm, title }) => gm && title)?.title ?? "", 108),
  };
}
