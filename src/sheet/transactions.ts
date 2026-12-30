import { evaluate } from "../common/expression";
import { sum } from "../common/records";

/** 「::」に続く式。1 つ目の組も式。数字の間には「,」があってもよい */
export const transaction = /(?<=::)([-+*/]?[0-9]+(?:[-+*/,][0-9]+)*)/g;

/** 「::」に続く式の値。「,」は取り除いて読む。計算できない式は 0 */
export const amountOf = (expression: string): number =>
  evaluate(expression.replaceAll(",", "")) ?? 0;

/** 文章の中の「::」に続く式を、書いた順に並べたもの */
const expressionsIn = (text: string): string[] => text.match(transaction) ?? [];

/** 文章の中の「::」とその後に続く式だけをつないだもの。式の合計は text と同じ */
export const onlyTransactions = (text: string): string =>
  expressionsIn(text)
    .map((expression) => `::${expression}`)
    .join("");

/** 文章の中の「::」に続く式の合計 */
export const sumOfTransactions = (text: string): number => sum(expressionsIn(text).map(amountOf));
