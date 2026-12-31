import { evaluate, halfWidthExpression } from "../common/expression";
import type { Rounding } from "../common/expression";
import { sum } from "../common/records";
import { withThousands } from "../common/text";

/** 「::」に続く式。1 つ目の組も式。数字の間には「,」があってもよい */
export const transaction = /(?<=::)([-+*/]?[0-9]+(?:[-+*/,][0-9]+)*)/g;

/** 「::」に続く式の値。割り算の端数は rounding で直す。「,」は取り除いて読む。計算できない式は 0 */
export const amountOf = (expression: string, rounding: Rounding): number =>
  evaluate(expression.replaceAll(",", ""), rounding) ?? 0;

/** 文章の中の「::」に続く式を、書いた順に並べたもの */
const expressionsIn = (text: string): string[] => text.match(transaction) ?? [];

/** 文章の中の「::」とその後に続く式だけを、全角から半角にして、3 桁ごとに「,」で区切ったもの */
export const tidiedTransactions = (text: string): string =>
  text.replace(/[:：]{2}([^:：]+)/g, (found, rest: string) => {
    const [expression] = expressionsIn(`::${halfWidthExpression(rest)}`);
    // 半角にしても文字の数は変わらないので、式の長さで元の文字を分ける
    return expression ? `::${withThousands(expression)}${rest.slice(expression.length)}` : found;
  });

/** 文章の最後に、label と「::」と式を続けた 1 行を書き足したもの。式は 3 桁ごとに「,」で区切る */
export const withTransaction = (text: string, label: string, expression: string): string =>
  `${text}${/[^\n]$/.test(text) ? "\n" : ""}${label} ::${withThousands(expression)}`;

/** コメントアウトの行を、「::」とその後に続く式だけにしたもの。式の合計は comment と同じ */
export const onlyTransactionsInComment = (comment: string): string =>
  `//${expressionsIn(comment)
    .map((expression) => `::${expression}`)
    .join("")}`;

/** 文章の中の「::」に続く式の合計。割り算の端数は rounding で直す */
export const sumOfTransactions = (text: string, rounding: Rounding): number =>
  sum(expressionsIn(text).map((expression) => amountOf(expression, rounding)));
