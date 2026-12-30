/** シートの値の表。name は行の見出しで、どの行にもなければ省く */
export interface SheetTable {
  columns: readonly string[];
  rows: readonly { name?: string; values: readonly string[] }[];
}

/** 並べた値を 1 行の文字にする */
export const rowText = (values: readonly (string | number)[]): string => values.join(" / ");

/** 表を、1 行目が列の見出しの文字にする。行がなければ「なし」 */
export function tableText({ columns, rows }: SheetTable): string {
  if (rows.length === 0) return "なし";
  const hasNames = rows.some(({ name }) => name !== undefined);
  return [
    rowText(hasNames ? ["", ...columns] : columns),
    ...rows.map(({ name = "", values }) => rowText(hasNames ? [name, ...values] : values)),
  ].join("\n");
}

/** 見出しの付いた文字にする */
export const sectionText = (title: string, ...parts: readonly string[]): string =>
  [`■${title}■`, ...parts].join("\n");
