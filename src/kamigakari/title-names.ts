import { plainText } from "../sheet/formatting";
import { titlesOf } from "./sheet";
import type { SheetContent } from "./sheet";

/**
 * シートに書いた称号の名前を、書式の記号とルビの読みを除いて並べたもの。
 * メイン称号、サブ称号、高位タレントの効果で取得した称号の順に並ぶ。除いて空になる名前は含めない
 */
export const titleNamesOf = (sheet: SheetContent): string[] =>
  titlesOf(sheet)
    .map(({ name }) => plainText(name))
    .filter((name) => name !== "");
