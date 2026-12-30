import { plainText } from "../sheet/formatting";
import type { Introduction } from "../sheet/output";
import { levelOf } from "./sheet";
import type { SheetContent } from "./sheet";
import { titleNamesOf } from "./title-names";

/** シートに書いたキャラクターの紹介。メモのほかは、書式の記号とルビの読みを除く */
export function introductionOf(sheet: SheetContent): Introduction {
  const person = {
    年齢: plainText(sheet.profile.年齢),
    性別: plainText(sheet.profile.性別),
    種族: plainText(sheet.race.name),
  };
  const titles = titleNamesOf(sheet);
  const items = { ...person, 世界干渉LV: String(levelOf(sheet)), 称号: titles.join("／") };
  return {
    items: Object.entries(items).map(([label, value]) => ({ label, value })),
    lines: [Object.values(person).join(" / "), titles.join(" / ")],
    note: sheet.memo,
  };
}
