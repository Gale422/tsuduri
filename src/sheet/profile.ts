import { halfWidth } from "../common/text";

/** 性別の記号。順に、男性、女性、どちらでもあるもの、性別がないもの */
export const genderSymbols = ["♂", "♀", "⚧", "―"] as const;

/** 後ろに付けた括弧の注記を消す */
const withoutNote = (text: string) => text.replace(/^(.+?)[(（].*?[)）]$/, "$1");

/** 自由に書いた性別を記号に分類する。分からなければ「？」 */
export function genderSymbolOf(gender: string): (typeof genderSymbols)[number] | "？" {
  const text = halfWidth(withoutNote(gender), /[Ａ-Ｚａ-ｚ]/g);
  const both = /両|半|トランス|ノンバ|non-?b|cross|Ft[MX]|Mt[FX]|^[XA]/i.test(text);
  const male = both || /男|おとこ|オトコ|♂|雄|オス|爺|漢|(?<!fe)m(ale|$)|(?<!wo)man/i.test(text);
  const female = both || /女|おんな|オンナ|♀|雌|メス|婆|娘|f(em(ale)?|$)|woman/i.test(text);
  if (male && female) return "⚧";
  if (/無|なし|^[-ー‐‑–—―−ｰ]$|non/i.test(text)) return "―";
  return male ? "♂" : female ? "♀" : "？";
}

/** 自由に書いた年齢から注記を消して、数字で終われば「歳」を付ける */
export function ageLabelOf(age: string): string {
  return halfWidth(withoutNote(age), /[０-９]/g).replace(/\d$/, "$&歳");
}
