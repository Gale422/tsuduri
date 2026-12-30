import { joinFilled } from "./text";

export const siteName = "tsuduri";

/** ブラウザのタブに出すページの題名。parts とサイトの名前をつなぎ、空の part は出さない */
export const pageTitle = (...parts: string[]): string =>
  joinFilled([...parts, siteName], " - ");
