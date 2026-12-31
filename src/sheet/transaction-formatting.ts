import type { Rounding } from "../common/expression";
import type { MarkupNode } from "../common/markdown";
import { withThousands } from "../common/text";
import { formattedText } from "./formatting";
import type { FormattedText } from "./formatting";
import { amountOf, transaction } from "./transactions";

/** 「::」に続く式を、3 桁ごとに区切って太字の要素に入れる。class は、式の値が正なら income、負なら expense */
const withAmounts = (nodes: readonly MarkupNode[], rounding: Rounding): MarkupNode[] =>
  nodes.flatMap((node): MarkupNode[] => {
    if (typeof node === "object") {
      return [{ ...node, children: withAmounts(node.children, rounding) }];
    }
    return node.split(transaction).map((part, index) => {
      if (index % 2 === 0) return part;
      const value = amountOf(part, rounding);
      const name = value > 0 ? "income" : value < 0 ? "expense" : "";
      return { tag: "strong", attrs: { class: name }, children: [withThousands(part)] };
    });
  });

/** 収支を書いた複数行の文字の書式を読む。「::」に続く式を目立たせる。割り算の端数は rounding で直す */
export function formattedTransactions(text: string, rounding: Rounding): FormattedText {
  const { heading, body } = formattedText(text, rounding);
  return { heading, body: withAmounts(body, rounding) };
}
