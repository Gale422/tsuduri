import { gzip } from "../common/gzip";
import { request } from "../common/request";
import type { EditedSheet, NewSheetOpening, SavedSheetOpening, SheetRequest } from "./api";
import type { CommonContent } from "./content";
import type { CommonListValues, ListOpening } from "./list";
import { normalizedTags } from "./tags";
import { versionSearch } from "./versions";
import type { Version } from "./versions";

/** 一覧画面を開くのに要るものを受け取る。query は検索の条件で、自分のシートだけを見る指定とタグを使う */
export async function openList<Values extends CommonListValues>(
  game: string,
  query: URLSearchParams,
): Promise<ListOpening<Values>> {
  return (await request("GET", `${game}/list?${query}`)).json();
}

/** 新しいシートの入力画面を開くのに要るものを受け取る。ログインしていなければ例外を投げる */
export async function openNewSheet(game: string): Promise<NewSheetOpening> {
  return (await request("GET", `${game}/new`)).json();
}

/**
 * 保存したシートの入力画面を開くのに要るものを受け取る。編集できないシートなら例外を投げる。
 * search はアドレスの「?」からの部分で、中身を開く版の指定を使う
 */
export async function openSavedSheet<Content extends CommonContent>(
  game: string,
  id: string,
  search: string,
): Promise<SavedSheetOpening<Content>> {
  return (await request("GET", `${game}/${id}${search}`)).json();
}

/** シートの版を、保存した順に受け取る。見る人に見せない版なら例外を投げる */
export async function listVersions(game: string, id: string): Promise<Version[]> {
  return (await request("GET", `${game}/${id}/versions`)).json();
}

/** シートの版に名前を付ける。空の文字列なら名前を消す。付けられなければ例外を投げる */
export async function nameVersion(
  game: string,
  id: string,
  { savedAt, name }: Version,
): Promise<void> {
  await request("PUT", `${game}/${id}/versions${versionSearch(savedAt)}`, { name });
}

/**
 * シートを保存する。id のシートがまだなければ作る。保存できなければ例外を投げる。
 * image は新しく付ける画像の data: の URL で、外す時は空の文字列、画像を変えない時は undefined
 */
export async function saveSheet(
  game: string,
  id: string,
  { content, visibility }: EditedSheet,
  image?: string,
): Promise<void> {
  const tidied = { ...content, tags: normalizedTags(content.tags) };
  const zippedContent = await gzip(JSON.stringify(tidied));
  await request("PUT", `${game}/${id}`, {
    zippedContent,
    visibility,
    image,
  } satisfies SheetRequest);
}

/** シートを削除する。削除できなければ例外を投げる */
export async function deleteSheet(game: string, id: string): Promise<void> {
  await request("DELETE", `${game}/${id}`);
}
