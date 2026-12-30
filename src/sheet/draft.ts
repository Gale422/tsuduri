import type { EditedSheet } from "./api";

/** 編集中のシート。image は画像の URL で、画像がなければ空の文字列 */
export interface EditingSheet extends EditedSheet {
  image: string;
}

/** 一度も保存していない新しいシートの下書き */
export interface Draft extends EditingSheet {
  /** 保存する先のシートの ID */
  id: string;
}

const keyOf = (game: string) => `draft-${game}`;

/** 下書きをブラウザに残す。残っているのは、ゲームごとに最後に残した 1 つだけ */
export const keepDraft = (game: string, draft: Draft): void =>
  localStorage.setItem(keyOf(game), JSON.stringify(draft));

/** 残っている下書き。中身と閲覧可否設定は、残した時のデータ形式のまま。なければ undefined */
export function keptDraft(game: string): Draft | undefined {
  const json = localStorage.getItem(keyOf(game));
  return json === null ? undefined : (JSON.parse(json) as Draft);
}

/** ID が id のシートの下書きが残っていれば消す */
export function discardDraft(game: string, id: string): void {
  if (keptDraft(game)?.id === id) localStorage.removeItem(keyOf(game));
}
