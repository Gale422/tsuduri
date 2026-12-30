import type { MarkdownIt } from "markdown-it";
import { addBlockRule, matchingLines, pushElement, pushText } from "../common/markdown";

/** 表の 1 行。「|」で囲んだセルの並びと、行末の行の種類 */
const row = /^\|(.*)\|([hc]?)[ \t]*$/;
/** 前に「\」のない「|」 */
const separator = /(?<!\\)\|/;

/** 表の初めの行に 1 つだけ書いて、表全体の見た目を決める印 */
const tableStyles = new Map<string, Record<string, string>>([
  ["data-table", { class: "data-table" }],
  ["max-table", { style: "width: 100%;" }],
]);
const cellStyles: Record<string, string> = {
  LEFT: "text-align: left;",
  CENTER: "text-align: center;",
  RIGHT: "text-align: right;",
  NOWRAP: "white-space: nowrap;",
  SMALL: "font-size: smaller;",
};
const widthLimits: Record<string, number> = { px: 300, em: 20, "%": 100 };

interface Column {
  width: string;
  style: string;
}

/** 表の 1 行のセル。plain は頭に「~」のないセルのタグ */
interface Row {
  cells: string[];
  plain: "th" | "td";
}

/** 頭に並んだ「CENTER:」などの指定を見た目の指定に直して、残りの文字と分ける */
function readStyle(cell: string): { style: string; rest: string } {
  const [marks] = /^(?:(?:LEFT|CENTER|RIGHT|NOWRAP|SMALL):)*/.exec(cell)!;
  const style = marks.split(":").map((mark) => cellStyles[mark] ?? "");
  return { style: style.join(""), rest: cell.slice(marks.length) };
}

/** 列の指定の行を読む。「>」だけの列は右の列と同じにする */
const readColumns = (cells: readonly string[]) =>
  cells.reduceRight<Column[]>((right, cell) => {
    if (cell === ">" && right[0]) return [right[0], ...right];
    const { style, rest } = readStyle(cell);
    const [, size, unit] = /^(\d+)(px|em|%)/.exec(rest) ?? [];
    const width = unit
      ? `width: calc(${Math.min(Number(size), widthLimits[unit]!)}${unit} + 1em + 1px);`
      : "";
    return [{ width, style }, ...right];
  }, []);

/** Markdown の区切りの行を読む。区切りの行でなければ undefined */
function readDelimiters(cells: readonly string[]): Column[] | undefined {
  if (!cells.every((cell) => /^:?-+:?$/.test(cell))) return undefined;
  return cells.map((cell) => {
    const side = !cell.endsWith(":") ? "" : cell.startsWith(":") ? "CENTER:" : "RIGHT:";
    return { width: "", style: readStyle(side).style };
  });
}

/** 表を読むようにする */
export function tableFormatting(markdown: MarkdownIt) {
  addBlockRule(markdown, "cells", row, (state, _found, start, end) => {
    const lines = matchingLines(state, start, end, row).map(([, text, kind]) => ({
      cells: text!.split(separator).map((cell) => cell.trim()),
      kind,
    }));
    const attrs = tableStyles.get(lines[0]!.cells.join("|"));

    let columns: Column[] = [];
    const head: Row[] = [];
    const body: Row[] = [];
    for (const { cells, kind } of attrs ? lines.slice(1) : lines) {
      const delimiters = body.length === 1 && head.length === 0 && readDelimiters(cells);
      if (kind === "c") columns = readColumns(cells);
      else if (kind === "h") head.push({ cells, plain: "td" });
      else if (delimiters) {
        columns = delimiters;
        head.push({ ...body.pop()!, plain: "th" });
      } else body.push({ cells, plain: "td" });
    }

    function pushRows(rows: readonly Row[]) {
      for (const [at, { cells, plain }] of rows.entries()) {
        pushElement(state, "tr", {}, () => {
          let colspan = 1;
          for (const [column, cell] of cells.entries()) {
            if (cell === ">") {
              colspan++;
              continue;
            }
            if (cell !== "~" || at === 0) {
              const isHeading = cell.startsWith("~");
              const { style, rest } = readStyle(isHeading ? cell.slice(1) : cell);
              let below = at + 1;
              while (rows[below]?.cells[column] === "~") below++;
              pushElement(
                state,
                isHeading ? "th" : plain,
                {
                  colspan: String(colspan),
                  rowspan: String(below - at),
                  style: (columns[column]?.style ?? "") + style,
                },
                () => pushText(state, rest),
              );
            }
            colspan = 1;
          }
        });
      }
    }

    pushElement(state, "div", { class: "table" }, () =>
      pushElement(state, "table", attrs ?? {}, () => {
        for (const { width } of columns) state.push("col", "col", 0).attrs = [["style", width]];
        if (head.length > 0) pushElement(state, "thead", {}, () => pushRows(head));
        pushElement(state, "tbody", {}, () => pushRows(body));
      }),
    );
    return start + lines.length;
  });
}
