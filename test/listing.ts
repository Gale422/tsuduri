import type { VueWrapper } from "@vue/test-utils";
import type { CommonListValues, ListRow } from "../src/sheet/list";

/** 一覧の行。values は、シートの中身から決まる値のうち、見る人に見せるもの */
export const rowOf = <Values extends CommonListValues>(
  id: string,
  values: Partial<Values>,
  common: Partial<ListRow> = {},
): ListRow<Values> => ({ id, player: "遊ぶ人", savedAt: 0, unlisted: false, ...common, values });

/** 一覧画面 page から読み取るもの */
export const readerOf = (page: VueWrapper) => ({
  /** 当てはまる要素の、続く空白を 1 つにした文字 */
  texts: (selector: string) =>
    page.findAll(selector).map((element) => element.text().replace(/\s+/g, " ")),
  /** 並んだシートの ID */
  ids: () => page.findAll("tbody .sheet").map((link) => link.attributes("href")!.slice(-6)),
});
