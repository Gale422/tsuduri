import { halfWidth } from "../common/text";

/** 空白区切りのタグをそろえる。続いた空白を半角の空白 1 つに、全角の英数字と「＋－＊／．，＿」を半角にする */
export function normalizedTags(tags: string): string {
  return halfWidth(tags.replace(/\s+/g, " "), /[０-９Ａ-Ｚａ-ｚ＋－＊／．，＿]/g);
}

/** 半角の空白で区切ったタグを、1 つずつに分ける */
export const tagsIn = (tags: string): string[] => tags.split(" ").filter((tag) => tag !== "");

/** 一覧画面でタグを検索する、アドレスの「?」からの部分 */
export const tagSearch = (tag: string): string => `?${new URLSearchParams({ tag })}`;
