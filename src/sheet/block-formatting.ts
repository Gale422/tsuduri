import type { MarkdownIt, StateBlock, Token } from "markdown-it";
import { evaluate } from "../common/expression";
import type { Rounding } from "../common/expression";
import {
  addBlockRule,
  addInlineRule,
  blockRuleOf,
  indentedLineOf,
  limitBlockRule,
  lineOf,
  matchingLines,
  pushElement,
  pushText,
  readLines,
  readRange,
} from "../common/markdown";
import { fenceEnd, fenceStart, replaceComments, replaceOutsideFences } from "./source-marks";
import { tableFormatting } from "./table-formatting";

/** 行末の「\\」と改行の代わりに入れて、1 行のまま改行を表す文字 */
const joint = "\u001f";

const dividers = {
  solid: /^-{3,}[ \t]*$/,
  dotted: /^\*(?: \*){3,}[ \t]*$/,
  dashed: /^-(?: -){3,}[ \t]*$/,
};
const alignment = /^(LEFT|CENTER|RIGHT):[ \t]*/i;
/** 寄せを終わらせるブロックの始まり。div は表を囲む要素 */
const alignmentEnds = new Set([
  "alignment",
  "heading_open",
  "hr",
  "div_open",
  "dl_open",
  "details_open",
]);
const definition = /^:([^|]*)\|(.*)$/;
const foldStart = /^\[([>vVｖＶ])\](?:(#{1,4})[ \t]+)?(.*)$/;
const foldEnd = /^\[-{3,}\][ \t]*$/;
const calculation = /^[-+]?\d+(?:[-+*/]\d+)+$/;

/** 複数行の欄だけで使える書式を読む時に、parse の env に渡すもの。rounding は、割り算の端数の直し方 */
export type BlockEnv = { rounding: Rounding };

/** 複数行の欄だけで使える書式も読むようにする。parse の env には BlockEnv が要る */
export function blockFormatting(markdown: MarkdownIt) {
  const { block, core } = markdown;

  // 箇条書きの中の行は、字下げして書く
  limitBlockRule(markdown, "fence", fenceStart, (state, line) =>
    (state.blkIndent > 0 ? lineOf : indentedLineOf)(state, line),
  );
  limitBlockRule(markdown, "list", /^(?:-|\d+\.)[ \t]/);
  limitBlockRule(markdown, "heading", /^#{1,4}[ \t]+\S/);
  const paragraph = blockRuleOf(markdown, "paragraph");
  block.ruler.enableOnly(["fence", "blockquote", "list", "heading", "paragraph"]);

  core.ruler.after("normalize", "source-marks", (state) => {
    const shown = replaceComments(state.src, () => "");
    state.src = replaceOutsideFences(shown, (part) => part.replace(/\\\\\n(?!$)/g, joint));
  });
  addInlineRule(markdown, "joint", /\u001f/y, (state) => state.push("hardbreak", "br", 0));
  // 書式を変換しない文字は、書いたとおりに戻す
  core.ruler.push("verbatim", ({ tokens }) => {
    for (const token of tokens.flatMap((token) => [token, ...(token.children ?? [])])) {
      if (token.type === "fence") {
        token.tag = "pre";
        token.content = token.content.replace(/\n$/, "");
      } else if (token.type !== "code_inline") continue;
      token.content = token.content.replaceAll(joint, "\\\\\n");
    }
  });

  addInlineRule(markdown, "framed", /@\[([^[\]\n]+)\]/dy, (state, { indices, 1: text }) =>
    pushElement(state, "span", { class: "framed" }, () => {
      readRange(state, indices![1]!);
      const { rounding } = state.env as BlockEnv;
      const value = calculation.test(text!) ? evaluate(text!, rounding) : undefined;
      if (value !== undefined) state.pending += `＝${value}`;
    }),
  );

  for (const [name, pattern] of Object.entries(dividers)) {
    addBlockRule(markdown, name, pattern, (state, _found, start) => {
      state.push("hr", "hr", 0).attrs = [["class", name]];
      return start + 1;
    });
  }

  tableFormatting(markdown);

  addBlockRule(markdown, "alignment", alignment, (state, [mark, side], start, end) => {
    state.push("alignment", "div", 0).attrs = [["class", side!.toLowerCase()]];
    // 書いた印の後ろの文字は、段落として読む
    state.bMarks[start] = state.bMarks[start]! + state.tShift[start]! + mark.length;
    state.tShift[start] = 0;
    if (state.isEmpty(start)) return start + 1;
    paragraph(state, start, end, false);
    return state.line;
  });

  // 寄せの印から、寄せを終わらせるブロックか、印を囲む要素の終わりの手前までを、1 つの要素にまとめる
  core.ruler.after("block", "alignments", (state) => {
    const tokens: Token[] = [];
    const levels: number[] = [];
    const close = () => new state.Token("alignment_close", "div", -1);
    for (const token of state.tokens) {
      const ends = (level: number) =>
        token.level < level || (token.level === level && alignmentEnds.has(token.type));
      while (levels.length > 0 && ends(levels.at(-1)!)) {
        levels.pop();
        tokens.push(close());
      }
      if (token.type === "alignment") {
        token.nesting = 1;
        levels.push(token.level);
      }
      tokens.push(token);
    }
    state.tokens = [...tokens, ...levels.map(close)];
  });

  addBlockRule(markdown, "definitions", definition, (state, _found, start, end) => {
    const lines = matchingLines(state, start, end, definition);
    const items: { term: string; text: string }[] = [];
    for (const [, term, text] of lines) {
      const last = items.at(-1);
      if (term!.trim() === "" && last) last.text += joint + text;
      else items.push({ term: term!, text: text! });
    }
    pushElement(state, "dl", {}, () => {
      for (const { term, text } of items) {
        pushElement(state, "dt", {}, () => pushText(state, term));
        pushElement(state, "dd", {}, () => pushText(state, text));
      }
    });
    return start + lines.length;
  });

  addBlockRule(markdown, "fold", foldStart, (state, [, mark, level, title], start, end) => {
    const close = closingLine(state, start, end);
    let next = close;
    pushElement(state, "details", mark === ">" ? {} : { open: "" }, () => {
      pushElement(state, "summary", {}, () => {
        const pushTitle = () => pushText(state, title!.trim() || "詳細");
        if (level) pushElement(state, `h${level.length}`, {}, pushTitle);
        else pushTitle();
      });
      pushElement(state, "div", {}, () => {
        next = readLines(state, start + 1, close);
      });
    });
    return next < close ? next : Math.min(close + 1, end);
  });

  // 箱の見出しの下の段にする
  core.ruler.after("block", "heading-levels", ({ tokens }) => {
    for (const token of tokens) {
      token.tag = token.tag.replace(/^h(\d)$/, (_tag, level) => `h${Number(level) + 2}`);
    }
  });

  // ブロックの間の空の行を、その行の数だけの余白にする
  core.ruler.after("block", "blank-lines", ({ src, tokens }) => {
    const lines = src.split("\n");
    const isBlank = (line: number) => line >= 0 && /^[ \t>]*$/.test(lines[line]!);
    const done = new Set<number>();
    for (const token of tokens) {
      if (!token.map || token.type === "inline") continue;
      const [start] = token.map;
      if (done.has(start)) continue;
      done.add(start);
      let above = start;
      while (isBlank(above - 1)) above--;
      if (above < start) token.attrJoin("style", `margin-top: ${start - above}lh;`);
    }
  });
}

/** start 行目から始まる折り畳みを閉じる行。中の折り畳みと、書式を変換しない複数の行は飛ばす。閉じていなければ end */
function closingLine(state: StateBlock, start: number, end: number): number {
  let depth = 0;
  let isFenced = false;
  for (let line = start; line < end; line++) {
    if ((isFenced ? fenceEnd : fenceStart).test(indentedLineOf(state, line))) isFenced = !isFenced;
    if (isFenced) continue;
    const text = lineOf(state, line);
    if (foldStart.test(text)) depth++;
    else if (foldEnd.test(text)) depth--;
    if (depth === 0) return line;
  }
  return end;
}
