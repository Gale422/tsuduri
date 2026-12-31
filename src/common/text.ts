/** 全角と半角の文字コードの差 */
const fullWidthOffset = "Ａ".charCodeAt(0) - "A".charCodeAt(0);

/** text の中の、pattern に合う全角の英数字と記号を半角にする。pattern には g のフラグが要る */
export function halfWidth(text: string, pattern: RegExp): string {
  return text.replace(pattern, (letter) =>
    String.fromCharCode(letter.charCodeAt(0) - fullWidthOffset),
  );
}

/** limit 文字を超える文字列を limit 文字で切って、後ろに「...」を付ける */
export function shortened(text: string, limit: number): string {
  const letters = [...text];
  return letters.length > limit ? `${letters.slice(0, limit).join("")}...` : text;
}

/** texts のうち空でないものを、separator でつなぐ */
export const joinFilled = (texts: readonly string[], separator: string): string =>
  texts.filter((text) => text !== "").join(separator);

/** 文字列の数字の間の「,」をすべて取り除いてから、整数を 3 桁ごとに「,」で区切る */
export const withThousands = (text: string): string =>
  text.replace(/(?<=\d),(?=\d)/g, "").replace(/(?<=\d)(?=(?:\d{3})+(?!\d))/g, ",");

/**
 * text の at 文字目と同じ所が、changed の何文字目かを返す。
 * changed は、text の「,」を足し引きしたもの。ほかの文字は、数と順が同じなら替わっていてもよい。
 * 「,」は全角でもよい
 */
export function samePlace(text: string, at: number, changed: string): number {
  const isComma = (letter: string | undefined) => letter === "," || letter === "，";
  let place = 0;
  for (const letter of text.slice(0, at).split("")) {
    while (!isComma(letter) && isComma(changed[place])) place++;
    if (isComma(letter) === isComma(changed[place])) place++;
  }
  return place;
}

/** 半角の空白で区切った語を、先頭から空白を含めて limit 文字に入るだけ残す */
export function wordsWithin(text: string, limit: number): string {
  const letters = [...text];
  if (letters.length <= limit) return text;
  return letters.slice(0, Math.max(letters.lastIndexOf(" ", limit), 0)).join("");
}
