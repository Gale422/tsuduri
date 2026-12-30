import { isGame } from "../games";
import type { GameKey } from "../games";
import { listValuesOf } from "../kamigakari/list";
import { sheetOutput } from "../kamigakari/output";
import { openFieldNames, sheetForOthers } from "../kamigakari/sheet";
import { summaryOf } from "../kamigakari/summary";
import type { CommonContent } from "../sheet/content";
import type { CommonListValues } from "../sheet/list";
import type { SheetOutput } from "../sheet/output";
import type { Secrecy } from "../sheet/visibility";
import { Refusal } from "./refusal";

/** ゲームごとに違う処理と決まり。content はどれも readContent で読んだもの */
export interface Game extends SheetOutput<CommonContent> {
  /**
   * 秘匿の範囲がほかの人に見せる欄だけを残して、ほかの欄を初めの値にした中身。
   * コメントアウトの行の文字は計算に使う式だけを残し、秘匿の範囲によらずほかの人に見せない欄は消す
   */
  contentForOthers(content: CommonContent, secrecy: Secrecy): CommonContent;
  /** キャラクターを 1 行で説明する文。書くものがなければ空の文字列 */
  summaryOf(content: CommonContent): string;
  /** 一覧の行のうち、シートの中身から決まる値 */
  listValuesOf(content: CommonContent): CommonListValues;
  /** 「データ・数値のみ秘匿」のシートでも、ほかの人に見せる欄と一覧の値の名前 */
  openFieldNames: readonly string[];
  /** 閲覧画面を 1 つにまとめた HTML */
  savedPage(): Promise<string>;
}

/** 略した名前から引く、ゲームごとの処理と決まり */
const games: Readonly<Record<GameKey, Game>> = {
  kamigakari: {
    ...sheetOutput,
    contentForOthers: sheetForOthers,
    summaryOf,
    listValuesOf,
    openFieldNames,
    savedPage: async () => (await import("../kamigakari/saved-page?single-html")).default,
  },
};

/** 略した名前で指すゲーム。ない名前なら断る */
export function gameNamed(name: string): Game {
  if (!isGame(name)) throw new Refusal(404, "ゲームが見つかりませんでした。");
  return games[name];
}
