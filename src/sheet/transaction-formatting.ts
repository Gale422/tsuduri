import type { MarkupNode } from "../common/markdown";
import { formattedText } from "./formatting";
import type { FormattedText } from "./formatting";
import { amountOf, transaction } from "./transactions";

/** 「::」に続く式を、太字の要素に入れる。class は、式の値が正なら income、負なら expense */
const withAmounts = (nodes: readonly MarkupNode[]): MarkupNode[] =>
  nodes.flatMap((node): MarkupNode[] => {
    if (typeof node === "object") return [{ ...node, children: withAmounts(node.children) }];
    return node.split(transaction).map((part, index) => {
      if (index % 2 === 0) return part;
      const value = amountOf(part);
      const name = value > 0 ? "income" : value < 0 ? "expense" : "";
      return { tag: "strong", attrs: { class: name }, children: [part] };
    });
  });

/** 収支を書いた複数行の文字の書式を読む。「::」に続く式を目立たせる */
export function formattedTransactions(text: string): FormattedText {
  const { heading, body } = formattedText(text);
  return { heading, body: withAmounts(body) };
}
