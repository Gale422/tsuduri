import type { CommonContent } from "./content";
import type { Version } from "./versions";
import type { Secrecy, Visibility } from "./visibility";

/** 入力画面で編集するシートの中身と閲覧可否設定 */
export interface EditedSheet<Content extends CommonContent = CommonContent> {
  content: Content;
  visibility: Visibility;
}

/** 保存で送るもの */
export interface SheetRequest {
  /** シートの中身の JSON を gzip で縮めて、16 進の文字にしたもの */
  zippedContent: string;
  visibility: Visibility;
  /** 新しく付ける画像の data: の URL で、外す時は空の文字列。画像を変えない時はない */
  image?: string;
}

/** 新しいシートの入力画面を開くのに要るもの */
export interface NewSheetOpening {
  /** 使っていないシートの ID */
  id: string;
  playerName: string;
}

/** 保存したシートの入力画面を開くのに要るもの。playerName は持ち主のプレイヤー名、image は画像の URL で、なければ空の文字列 */
export interface SavedSheetOpening<
  Content extends CommonContent = CommonContent,
> extends EditedSheet<Content> {
  playerName: string;
  image: string;
}

/** 閲覧画面を開くのに要るもの */
export interface ViewOpening<Content extends CommonContent = CommonContent> {
  /** 持ち主のプレイヤー名 */
  playerName: string;
  secrecy: Secrecy;
  /** 出す版。全て秘匿したシートをほかの人が見る時はない */
  version?: Version;
  /** 出す版の中身。秘匿したシートをほかの人が見る時は、見せない欄が新しいシートの初めの値 */
  content: Content;
  /** 画像の URL。画像がないか見せない時は空の文字列 */
  image: string;
  /** 見る人が、作者として扱う人か */
  isAuthor: boolean;
  /** 版を指定して開いたか */
  isPast: boolean;
}

/** 閲覧画面を開けない時に、代わりに受け取るもの */
export interface ViewRefusal {
  /** 画面に出す理由 */
  reason: string;
}
