import { halfWidth } from "./text";

/** 割り算の端数の直し方。0 以上の商を受け取って整数を返す */
export type Rounding = (quotient: number) => number;

/**
 * 整数と + - * / とかっこの式を計算する。空の式は 0。計算できない式は undefined。
 * 整数は 3 桁ごとに「,」で区切ってもよく、整数と記号の間には空白を入れてもよい。
 * 割り算の端数は 1 回ごとに rounding で直す。負の商は、符号を除いた数の端数を直す
 */
export function evaluate(expression: string, rounding: Rounding): number | undefined {
  const tokens = expression.replace(/,(\d{3})(?!\d)/g, "$1").match(/\d+|[^\d ]/g) ?? [];
  if (tokens.length === 0) return 0;

  let at = 0;
  function sum(): number {
    let value = product();
    while (tokens[at] === "+" || tokens[at] === "-") {
      value += tokens[at++] === "+" ? product() : -product();
    }
    return value;
  }
  function product(): number {
    let value = factor();
    while (tokens[at] === "*" || tokens[at] === "/") {
      value = tokens[at++] === "*" ? value * factor() : rounded(value / factor());
    }
    return value;
  }
  function rounded(quotient: number): number {
    return Math.sign(quotient) * rounding(Math.abs(quotient));
  }
  function factor(): number {
    const token = tokens[at++];
    if (token === "+") return factor();
    if (token === "-") return -factor();
    if (token === "(") {
      const value = sum();
      return tokens[at++] === ")" ? value : NaN;
    }
    return token === undefined || !/^\d/.test(token) ? NaN : Number(token);
  }

  const value = sum();
  // 0 を足すと、-0 が 0 になる
  return at === tokens.length && Number.isFinite(value) ? value + 0 : undefined;
}

/**
 * 全角で書いた式の数字と記号と空白を半角にする。文字の数は変えない。
 * 式の中で引き算の記号の所にある「ー」と「−」は「-」にする
 */
export const halfWidthExpression = (text: string): string =>
  halfWidth(text, /[０-９＋－＊／（），]/g)
    .replaceAll("　", " ")
    .replace(/(?<=^|[\d +\-*/(),])[ー−](?=[\d (])/g, "-");
