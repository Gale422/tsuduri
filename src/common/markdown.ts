import type { MarkdownIt, StateBlock, StateInline, Token } from "markdown-it";

/** 文字か、中身を持つ HTML の要素 */
export type MarkupNode = string | MarkupElement;

export interface MarkupElement {
  tag: string;
  attrs: Record<string, string | number>;
  children: MarkupNode[];
}

/** 並んだ始まりと終わりの印を、文字と要素の入れ子に直す */
export function nodesOf(tokens: readonly Token[]): MarkupNode[] {
  const root: MarkupNode[] = [];
  const parents = [root];
  function read(tokens: readonly Token[]) {
    for (const { nesting, tag, attrs, content, children, hidden } of tokens) {
      if (hidden) continue;
      if (children) read(children);
      else if (nesting === -1) parents.pop();
      else if (tag) {
        const element = {
          tag,
          attrs: Object.fromEntries(attrs ?? []),
          children: content ? [content] : [],
        };
        parents.at(-1)!.push(element);
        if (nesting === 1) parents.push(element.children);
      } else if (content) parents.at(-1)!.push(content);
    }
  }
  read(tokens);
  return root;
}

/** tag の要素を足す。fill が足したものはその要素の中身になる */
export function pushElement(
  state: StateInline | StateBlock,
  tag: string,
  attrs: Record<string, string>,
  fill: () => void,
) {
  state.push(`${tag}_open`, tag, 1).attrs = Object.entries(attrs);
  fill();
  state.push(`${tag}_close`, tag, -1);
}

/** 今の位置から pattern に合う文字を、read で読む決まりを足す。pattern には y のフラグが要る */
export function addInlineRule(
  markdown: MarkdownIt,
  name: string,
  pattern: RegExp,
  read: (state: StateInline, found: RegExpExecArray) => void,
) {
  markdown.inline.ruler.before("escape", name, (state, silent) => {
    pattern.lastIndex = state.pos;
    const found = pattern.exec(state.src);
    if (!found) return false;
    const end = state.pos + found[0].length;
    if (end > state.posMax) return false;
    if (!silent) read(state, found);
    state.pos = end;
    return true;
  });
}

/** 文字の start から end の手前までを、書式も読んで足す */
export function readRange(state: StateInline, [start, end]: [number, number]) {
  const { posMax } = state;
  [state.pos, state.posMax] = [start, end];
  state.md.inline.tokenize(state);
  state.posMax = posMax;
}

/** line 行目の、字下げも残した文字 */
export const indentedLineOf = (state: StateBlock, line: number) =>
  state.src.slice(state.bMarks[line], state.eMarks[line]);

/** line 行目の、字下げを除いた文字 */
export const lineOf = (state: StateBlock, line: number) =>
  state.src.slice(state.bMarks[line]! + state.tShift[line]!, state.eMarks[line]);

/**
 * pattern に合う行から始まるブロックを、read で読む決まりを足す。
 * read は要素を 1 つ足して、読み終えた次の行を返す
 */
export function addBlockRule(
  markdown: MarkdownIt,
  name: string,
  pattern: RegExp,
  read: (state: StateBlock, found: RegExpExecArray, start: number, end: number) => number,
) {
  markdown.block.ruler.before(
    "blockquote",
    name,
    (state, start, end, silent) => {
      // 4 つ以上の空白の字下げは、どのブロックの始まりにもならない
      if (state.sCount[start]! - state.blkIndent >= 4) return false;
      const found = pattern.exec(lineOf(state, start));
      if (!found) return false;
      if (silent) return true;
      const first = state.tokens.length;
      state.line = read(state, found, start, end);
      state.tokens[first]!.map = [start, state.line];
      return true;
    },
    { alt: ["paragraph", "blockquote", "list"] },
  );
}

/** 初めからある決まり name を取り出す。name のほかのブロックの決まりは効かなくなる */
export function blockRuleOf({ block: { ruler } }: MarkdownIt, name: string) {
  ruler.enableOnly(name);
  return ruler.getRules("")[0]!;
}

/**
 * 初めからある決まり name を、textOf が返す行の文字が pattern に合う行だけから始まるようにする。
 * name のほかのブロックの決まりは効かなくなる
 */
export function limitBlockRule(
  markdown: MarkdownIt,
  name: string,
  pattern: RegExp,
  textOf: (state: StateBlock, line: number) => string = lineOf,
) {
  const rule = blockRuleOf(markdown, name);
  markdown.block.ruler.at(
    name,
    (state, start, end, silent) =>
      pattern.test(textOf(state, start)) && rule(state, start, end, silent),
    { alt: ["paragraph", "blockquote"] },
  );
}

/** start 行目から pattern に合う行が続く間の、合った結果 */
export function matchingLines(
  state: StateBlock,
  start: number,
  end: number,
  pattern: RegExp,
): RegExpExecArray[] {
  const lines = [];
  for (let line = start; line < end && state.sCount[line]! >= state.blkIndent; line++) {
    const found = pattern.exec(lineOf(state, line));
    if (!found) break;
    lines.push(found);
  }
  return lines;
}

/** 書式を読む文字を足す */
export function pushText(state: StateBlock, text: string) {
  const token = state.push("inline", "", 0);
  token.content = text;
  token.children = [];
}

/** start 行目から end 行目の手前までを、ブロックの書式も読んで足す。読み終えた次の行を返す */
export function readLines(state: StateBlock, start: number, end: number): number {
  state.line = start;
  state.md.block.tokenize(state, start, end);
  return Math.min(state.line, end);
}
