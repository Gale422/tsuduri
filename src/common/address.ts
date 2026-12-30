// search はどれも、アドレスの「?」からの部分

/** ゲームの一覧画面のアドレス */
export const listUrl = (game: string, search = ""): string => `/${game}/${search}`;

/** ゲームの一覧画面のアドレス。ゲームがなければ、サイトのトップページ */
export const homeUrl = (game?: string): string => (game ? listUrl(game) : "/");

/** 新しいシートの入力画面のアドレス */
export const newSheetUrl = (game: string): string => `/${game}/new`;

/** 書式の説明の画面のアドレス */
export const helpUrl = (game: string): string => `/${game}/help`;

/** ID が指すシートの閲覧画面のアドレス */
export const sheetUrl = (game: string, id: string, search = ""): string =>
  `/${game}/${id}${search}`;

/** ID が指すシートの出力の API のアドレス */
export const outputUrl = (
  game: string,
  id: string,
  format: "json" | "html",
  search = "",
): string => `/api/${game}/${id}/${format}${search}`;

/** ID が指すシートの入力画面のアドレス */
export const editUrl = (game: string, id: string, search = ""): string =>
  `/${game}/${id}/edit${search}`;

/** ID が指すシートを写した、新しいシートの入力画面のアドレス */
export const copyUrl = (game: string, id: string, search = ""): string =>
  `/${game}/${id}/copy${search}`;
