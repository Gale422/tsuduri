/**
 * 整数と + - * / とかっこの式を計算する。空の式は 0。計算できない式は undefined。
 * 整数は 3 桁ごとに「,」で区切ってもよく、整数と記号の間には空白を入れてもよい
 */
export function evaluate(expression: string): number | undefined {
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
      value = tokens[at++] === "*" ? value * factor() : value / factor();
    }
    return value;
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
  return at === tokens.length && Number.isFinite(value) ? value : undefined;
}
