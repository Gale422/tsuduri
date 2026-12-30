import { plainText } from "../sheet/formatting";
import type { SheetContent } from "./sheet";
import { titleNamesOf } from "./title-names";

/** シートを 1 行で説明する文。書式の記号とルビの読みを除いて、値のない項目は出さない */
export function summaryOf(sheet: SheetContent): string {
  const items = {
    種族: plainText(sheet.race.name),
    性別: plainText(sheet.profile.性別),
    年齢: plainText(sheet.profile.年齢),
    称号: titleNamesOf(sheet).join("／"),
  };
  return Object.entries(items)
    .filter(([, text]) => text !== "")
    .map(([label, text]) => `${label}:${text}`)
    .join("　");
}
