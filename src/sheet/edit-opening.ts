import { dataUrlOf } from "../common/data-url";
import { send } from "../common/request";
import type { CommonContent } from "./content";
import { copySource, draftSource, pastVersionSource } from "./content-source";
import type { ContentSource } from "./content-source";
import { discardDraft, keptDraft } from "./draft";
import type { Draft } from "./draft";
import { openNewSheet, openSavedSheet } from "./storage";
import { readVisibility } from "./visibility";
import type { Visibility } from "./visibility";

/** 入力画面で編集を始めるもの */
export interface EditOpening {
  /** 保存する先のシートの ID */
  id: string;
  playerName: string;
  /** 編集を始める中身。初めから書く時はない */
  content?: CommonContent;
  visibility: Visibility;
  /** 画像の URL。画像がなければ空の文字列 */
  image: string;
  /** 一度でも保存したシートか */
  saved: boolean;
  /** 最新の版でない中身から始める時の、その出どころ */
  source?: ContentSource;
}

const restoringQuestion = `入力途中の新規シートが残っています。復元しますか？
キャンセルすると、入力途中のシートを破棄して新規作成を始めます。`;

/** 画面が手前に出るまで待つ */
const pageShown = () =>
  new Promise<void>((resolve) => {
    if (!document.hidden) return resolve();
    document.addEventListener("visibilitychange", () => resolve(), { once: true });
  });

/** 下書きが残っていれば、復元するかを尋ねる。復元するなら返し、しないなら消す */
async function restoredDraft(game: string): Promise<Draft | undefined> {
  const draft = keptDraft(game);
  if (!draft) return undefined;
  // 裏のタブで尋ねると、ブラウザが問いを出さずに断ったことにする
  await pageShown();
  if (confirm(restoringQuestion)) return draft;
  discardDraft(game, draft.id);
  return undefined;
}

/** 新しいシートを書き始めるか、下書きを復元する。ログインしていなければ例外を投げる */
export async function startNewSheet(game: string): Promise<EditOpening> {
  const opening = await openNewSheet(game);
  const draft = await restoredDraft(game);
  return {
    ...opening,
    image: "",
    ...draft,
    visibility: readVisibility(draft?.visibility),
    saved: false,
    source: draft && draftSource,
  };
}

/**
 * 保存したシートの編集を始める。編集できないシートなら例外を投げる。
 * search はアドレスの「?」からの部分で、中身を開く版の指定を使う
 */
export async function reopenSheet(game: string, id: string, search: string): Promise<EditOpening> {
  const opening = await openSavedSheet(game, id, search);
  return { ...opening, id, saved: true, source: pastVersionSource(search) };
}

/** url の画像の中身を表す、data: の URL */
async function embeddedImage(url: string): Promise<string> {
  const image = await (await send(url)).blob();
  return dataUrlOf(image.type, new Uint8Array(await image.arrayBuffer()));
}

/**
 * 保存したシートを写して、新しいシートを書き始める。編集できないシートなら例外を投げる。
 * search はアドレスの「?」からの部分で、写す版の指定を使う
 */
export async function copySheet(game: string, id: string, search: string): Promise<EditOpening> {
  const [opening, { content, visibility, image }] = await Promise.all([
    openNewSheet(game),
    openSavedSheet(game, id, search),
  ]);
  return {
    ...opening,
    content,
    visibility,
    image: image && (await embeddedImage(image)),
    saved: false,
    source: copySource(game, id, search, content),
  };
}
