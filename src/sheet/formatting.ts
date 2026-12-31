import MarkdownParser from "markdown-it";
import type { MarkdownIt } from "markdown-it";
import cjkFriendly from "markdown-it-cjk-friendly";
import type { Rounding } from "../common/expression";
import type { MarkupNode } from "../common/markdown";
import { addInlineRule, nodesOf, pushElement, readRange } from "../common/markdown";
import { blockFormatting } from "./block-formatting";
import type { BlockEnv } from "./block-formatting";
import { sheetIdPattern } from "./sheet-id";

/** 書式の始まりになりうる文字の手前まで */
const ordinary = /[^\n\u001f!#$%&*+\-:<=>@[\\\]^_`{}~|《]+/y;

/** 読む書式を、どの文字の欄でも使えるものだけにする */
function inlineFormatting(markdown: MarkdownIt) {
  const { inline, linkify, core } = markdown;

  // リンクにするのは http と https の URL だけ
  const isUrl = (url: string) => /^https?:/i.test(url);
  markdown.validateLink = isUrl;
  linkify.set({ fuzzyLink: false, fuzzyEmail: false, fuzzyIP: false });
  core.ruler.push("new-tab", ({ tokens }) => {
    for (const token of tokens.flatMap(({ children }) => children ?? [])) {
      if (isUrl(String(token.attrGet("href")))) token.attrSet("target", "_blank");
    }
  });

  inline.ruler.enableOnly([
    "text",
    "linkify",
    "newline",
    "escape",
    "backticks",
    "strikethrough",
    "emphasis",
    "link",
  ]);
  inline.ruler.at("text", (state, silent) => {
    ordinary.lastIndex = state.pos;
    const found = ordinary.exec(state.src.slice(0, state.posMax));
    if (!found) return false;
    if (!silent) state.pending += found[0];
    state.pos = ordinary.lastIndex;
    return true;
  });

  /** pattern に合う文字の 1 つ目の組を、書式も読んで tag の要素に入れる */
  const enclose = (name: string, pattern: RegExp, tag: string, attrs: Record<string, string> = {}) =>
    addInlineRule(markdown, name, pattern, (state, { indices }) =>
      pushElement(state, tag, attrs, () => readRange(state, indices![1]!)),
    );
  /** pattern に合う文字の 1 つ目の組を、書式にせずに文字のまま出す */
  const keep = (name: string, pattern: RegExp) =>
    addInlineRule(markdown, name, pattern, (state, found) => (state.pending += found[1]));

  enclose("underline", /__([^\n]+?)__/dy, "u");
  enclose("dots", /《《([^《》\n]+)》》/dy, "span", { class: "dots" });
  enclose("transparent", /\{\{([^{}\n]+)\}\}/dy, "span", { class: "transparent" });
  addInlineRule(markdown, "ruby", /\|([^|《》\n]+)《([^《》\n]+)》/dy, (state, { indices }) =>
    pushElement(state, "ruby", {}, () => {
      readRange(state, indices![1]!);
      pushElement(state, "rt", {}, () => readRange(state, indices![2]!));
    }),
  );
  addInlineRule(
    markdown,
    "sheet",
    // 名前の中の「[ ]」は、組になっているものだけ
    new RegExp(String.raw`\[((?:[^[\]\n]|\[[^[\]\n]*\])+)#(${sheetIdPattern})\]`, "dy"),
    (state, { indices, 2: id }) =>
      pushElement(state, "a", { href: `./${id}` }, () => readRange(state, indices![1]!)),
  );
  keep("underscore", /(_+)/y);
  keep("multiplication", /(?<!\*)(\*)(?!\*)(?:(?=\d)|(?<=[0-9A-Za-z(){}]\*)(?=[0-9A-Za-z(){}]))/y);
  // 部品が「\」の後ろで受け付けるのは、半角の記号だけ
  keep("escaped-bracket", /\\(《+)/y);
}

const newMarkdown = () =>
  new MarkdownParser({ breaks: true, linkify: true }).use(cjkFriendly).use(inlineFormatting);

/** 読む書式を、名前で選んだものだけにする */
function newLimitedMarkdown(...names: string[]) {
  const markdown = new MarkdownParser().use(inlineFormatting);
  markdown.inline.ruler.enableOnly(["text", ...names]);
  return markdown;
}

const lineMarkdown = newMarkdown();
const textMarkdown = newMarkdown().use(blockFormatting);
const rubyMarkdown = newLimitedMarkdown("ruby");
const linkMarkdown = newLimitedMarkdown("link", "sheet");

/** 1 行の文字の書式を読む */
export const formattedLine = (line: string): MarkupNode[] =>
  nodesOf(lineMarkdown.parseInline(line, {}));

/** 1 行の文字のルビだけを読む。ほかの書式は書いた文字のまま */
export const rubiedLine = (line: string): MarkupNode[] =>
  nodesOf(rubyMarkdown.parseInline(line, {}));

/** 書式を読んだ複数行の文字。heading は全体の見出し */
export interface FormattedText {
  heading?: MarkupNode[];
  body: MarkupNode[];
}

/** 画面に出すものがあるか */
export const hasContent = ({ heading, body }: FormattedText): boolean =>
  heading !== undefined || body.length > 0;

/**
 * 複数行の文字の書式を読む。1 行目がいちばん大きな見出しなら、その中身を heading に分ける。
 * 計算する式の割り算の端数は rounding で直す
 */
export function formattedText(text: string, rounding: Rounding): FormattedText {
  const env: BlockEnv = { rounding };
  const nodes = nodesOf(textMarkdown.parse(text, env));
  const [first, ...rest] = nodes;
  return text.startsWith("# ") && typeof first === "object" && first.tag === "h3"
    ? { heading: first.children, body: rest }
    : { body: nodes };
}

/** 入れ子の中の文字をつなぐ。ルビの読みは writeReading で直してからつなぎ、writeReading がなければ除く */
const textOf = (
  nodes: readonly MarkupNode[],
  writeReading: (reading: string) => string = () => "",
): string =>
  nodes
    .map((node) => {
      if (typeof node === "string") return node;
      const text = textOf(node.children, writeReading);
      return node.tag === "rt" ? writeReading(text) : text;
    })
    .join("");

/** 1 行の文字から書式の記号とルビの読みを除いて、前と後ろの空白を取る */
export const plainText = (line: string): string => textOf(formattedLine(line)).trim();

/** 1 行の文字から書式の記号を除く。ルビは「文字(読み)」にする */
export const undecoratedLine = (line: string): string =>
  textOf(formattedLine(line), (reading) => `(${reading})`);

/** 1 行の文字のリンクを、その中の文字にする。ほかの書式は書いた文字のまま */
export const unlinkedLine = (line: string): string =>
  textOf(nodesOf(linkMarkdown.parseInline(line, {})));
