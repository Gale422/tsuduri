import { valuesOf } from "../common/choice";
import type { Choice } from "../common/choice";
import { fields, oneOf } from "../common/reader";

/** 秘匿の範囲。空の文字列は全て開示、battle はデータと数値だけ秘匿、all は全て秘匿 */
export type Secrecy = "" | "battle" | "all";

/** 一覧への表示。空の文字列は非表示、1 は表示 */
export type Listing = "" | "1";

/** 秘匿の範囲の選択肢。選ぶ欄に並べる順に並ぶ */
export const secrecies: readonly Choice<Secrecy>[] = [
  { value: "", label: "内容を全て開示" },
  { value: "battle", label: "データ・数値のみ秘匿" },
  { value: "all", label: "内容を全て秘匿" },
];

/** 一覧への表示の選択肢。選ぶ欄に並べる順に並ぶ */
export const listings: readonly Choice<Listing>[] = [
  { value: "1", label: "一覧に表示" },
  { value: "", label: "一覧には非表示" },
];

/** シートの閲覧可否設定 */
export interface Visibility {
  secrecy: Secrecy;
  listing: Listing;
}

/** 閲覧可否設定を読む。初めの値は新しいシートの設定 */
export const readVisibility = fields<Visibility>({
  secrecy: oneOf(valuesOf(secrecies), ""),
  listing: oneOf(valuesOf(listings), "1"),
});

/** 一覧に表示する設定か */
export const isListed = (listing: Listing): boolean => listing === "1";

/** 秘匿の範囲が、ほかの人に全部の値を見せるか */
export const isFullyDisclosed = (secrecy: Secrecy): boolean => secrecy === "";

/** 秘匿の範囲が、ほかの人にプレイヤー名のほかを何も見せないか */
export const isFullyHidden = (secrecy: Secrecy): boolean => secrecy === "all";

/** 見る人に見せない値があるか。isAuthor は、見る人が作者か */
export const isRestricted = (secrecy: Secrecy, isAuthor: boolean): boolean =>
  !isAuthor && !isFullyDisclosed(secrecy);

/** 秘匿の範囲が、ほかの人に name の値を見せるか。openNames はデータと数値だけ秘匿する時に見せる値の名前 */
export const isDisclosed = (
  name: string,
  secrecy: Secrecy,
  openNames: readonly string[],
): boolean => isFullyDisclosed(secrecy) || (secrecy === "battle" && openNames.includes(name));

/** 値の組から、秘匿の範囲がほかの人に見せる値だけを残す。openNames はデータと数値だけ秘匿する時に見せる値の名前 */
export const disclosed = <T extends object>(
  values: T,
  secrecy: Secrecy,
  openNames: readonly string[],
): Partial<T> =>
  Object.fromEntries(
    Object.entries(values).filter(([name]) => isDisclosed(name, secrecy, openNames)),
  ) as Partial<T>;
