import type { VueWrapper } from "@vue/test-utils";

export const withoutSpaces = (text: string) => text.replace(/\s+/g, "");

/** ヘッダーとツールバーの、名前とボタン。リンクなら行き先も付け、開いた窓の中のものは除く */
export const headerItems = (page: VueWrapper) =>
  page
    .findAll(".site-header :is(a, button, .crumb)")
    .filter(({ element }) => !element.closest("[popover]"))
    .map((item) => {
      const name = item.attributes("aria-label") ?? withoutSpaces(item.text());
      const url = item.attributes("href");
      return url === undefined ? name : `${name} ${url}`;
    });

/** page の中の、selector に当てはまる要素の、空白を除いた文字 */
export const textsIn = (page: VueWrapper, selector: string) =>
  page.findAll(selector).map((element) => withoutSpaces(element.text()));
