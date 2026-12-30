import { recordOf } from "../common/records";
import type { CommonContent } from "./content";
import { replaceComments } from "./source-marks";
import { disclosed } from "./visibility";
import type { Secrecy } from "./visibility";

/**
 * シートの中身から、秘匿の範囲がほかの人に見せる欄だけを残して、ほかの欄を blank の値にしたもの。
 * openFields はデータと数値だけ秘匿する時に見せる欄の名前で、シートの装飾設定はなくても見せる。
 * replacements は複数行の書式を使える欄の名前から引く、その欄のコメントアウトの行の替え方
 */
export function contentForOthers<
  Field extends string,
  Content extends CommonContent & Record<Field, string>,
>(
  content: Content,
  blank: Content,
  secrecy: Secrecy,
  openFields: readonly string[],
  replacements: Readonly<Record<Field, (comment: string) => string>>,
): Content {
  const shown = { ...blank, ...disclosed(content, secrecy, [...openFields, "design"]) };
  return {
    ...shown,
    ...recordOf(Object.keys(replacements) as Field[], (field) =>
      replaceComments(shown[field], replacements[field]),
    ),
  };
}
