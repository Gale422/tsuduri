import type { CommonContent } from "../sheet/content";
import type { Version } from "../sheet/versions";
import { isDisclosed } from "../sheet/visibility";
import type { Visibility } from "../sheet/visibility";
import type { Call } from "./call";
import { gameNamed } from "./games";
import type { Game } from "./games";
import { findSender } from "./login-routes";
import { isAuthor, missing, savedAtIn, sheetKeyOf } from "./sheet-routes";
import { findSheet } from "./sheets";
import type { SheetKey } from "./sheets";

/** 要求を送った人に見せるシート */
export interface ShownSheet {
  key: SheetKey;
  game: Game;
  playerName: string;
  visibility: Visibility;
  version: Version;
  /** 見せる欄だけに値がある中身 */
  content: CommonContent;
  /** 画像の ID。画像がないか見せないなら null */
  imageId: string | null;
  /** 作者として扱う人に見せるものか */
  asAuthor: boolean;
  /** 版を指定して開いたか */
  isPast: boolean;
}

/**
 * アドレスが指すシート。アドレスの「?log=」は見せる版。
 * 「?check-view」があれば、作者として扱う人にも、ほかの人に見せるものと同じものにする。
 * シートか版がなければ断る
 */
export async function shownSheetOf(call: Call): Promise<ShownSheet> {
  const { env, params, url } = call;
  const game = gameNamed(params.game!);
  const key = sheetKeyOf(call);
  const savedAt = savedAtIn(call);
  const [account, sheet] = await Promise.all([findSender(call), findSheet(env.DB, key, savedAt)]);
  if (!sheet) throw await missing(env.DB, key, savedAt);

  const { owner, playerName, visibility, version } = sheet;
  const { secrecy } = visibility;
  const asAuthor = isAuthor(env, account, owner) && !url.searchParams.has("check-view");
  const saved = game.readContent(sheet.content);
  const showsImage = asAuthor || isDisclosed("image", secrecy, game.openFieldNames);
  return {
    key,
    game,
    playerName,
    visibility,
    version,
    content: asAuthor ? saved : game.contentForOthers(saved, secrecy),
    imageId: showsImage ? sheet.image : null,
    asAuthor,
    isPast: savedAt !== undefined,
  };
}
