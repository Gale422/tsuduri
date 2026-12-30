import type { NewSheetOpening, SavedSheetOpening, SheetRequest } from "../sheet/api";
import { fields, optional, text } from "../common/reader";
import { unsavableReasonOf } from "../sheet/content";
import type { CommonContent } from "../sheet/content";
import { isSheetId } from "../sheet/sheet-id";
import { isVersionName, savedAtOf } from "../sheet/versions";
import type { Version } from "../sheet/versions";
import { disclosed, isRestricted, readVisibility } from "../sheet/visibility";
import { bodyOf, misshapen, shapedBy } from "./body";
import { done, nowInSeconds } from "./call";
import type { Call } from "./call";
import { gameNamed } from "./games";
import type { Game } from "./games";
import { gunzip } from "./gzip";
import { imageUrlOf } from "./image-routes";
import { imageIn } from "./images";
import type { Image } from "./images";
import { accountOf, findSender, isAdmin } from "./login-routes";
import type { Account } from "./logins";
import { Refusal } from "./refusal";
import {
  deleteSheet,
  findAccess,
  findSheet,
  isDeleted,
  nameVersion,
  saveSheet,
  unusedId,
  versionsOf,
} from "./sheets";
import type { SheetKey } from "./sheets";

/** シートの中身の大きさの上限のバイト数。縮めた後と、縮める前 */
const zippedLimit = 100_000;
const contentLimit = 2_000_000;

const readSheetRequest = fields<SheetRequest>({
  zippedContent: text(),
  visibility: readVisibility,
  image: optional(text()),
});
const readVersionName = fields<Pick<Version, "name">>({ name: text() });

/** アドレスが指すシート */
export const sheetKeyOf = ({ params }: Call): SheetKey => ({ game: params.game!, id: params.id! });

const versionNotFound = () => new Refusal(404, "過去ログが見つかりませんでした。");

/** アドレスの「?log=」が指す版の日時。「?log=」がなければ undefined。日時の形でなければ断る */
export function savedAtIn({ url }: Call): number | undefined {
  const log = url.searchParams.get("log");
  if (log === null) return undefined;
  const savedAt = savedAtOf(log);
  if (savedAt === undefined) throw versionNotFound();
  return savedAt;
}

/** 見つからなかったシートか、savedAt に保存した版の、断る理由 */
export async function missing(db: D1Database, key: SheetKey, savedAt?: number): Promise<Refusal> {
  if (await isDeleted(db, key)) return new Refusal(410, "削除されたシートです。");
  return savedAt === undefined
    ? new Refusal(404, "シートが見つかりませんでした。")
    : versionNotFound();
}

/** 秘匿したシートを、見せない人に求められた時の、断る理由 */
export const restricted = () => new Refusal(403, "閲覧が制限されているデータです。");

/** account が、owner のシートの作者として扱う人か */
export const isAuthor = (env: Env, account: Account | undefined, owner: number): boolean =>
  account !== undefined && (account.id === owner || isAdmin(env, account));

const tooLarge = () =>
  new Refusal(413, "シートの文字が多すぎて保存できません。文字を減らしてください。");

/** 要求で届いた、シートの中身。大きすぎるか、ゲームの中身の形に合わないか、保存できない中身なら断る */
async function contentIn({ readContent }: Game, zippedContent: string): Promise<CommonContent> {
  // 16 進の文字は 2 文字で 1 バイト
  if (zippedContent.length > zippedLimit * 2) throw tooLarge();
  const json = await Promise.try(gunzip, zippedContent, contentLimit).catch(() => {
    throw misshapen();
  });
  if (json === undefined) throw tooLarge();
  const content = await shapedBy(readContent, Promise.try(() => JSON.parse(json)));
  const reason = unsavableReasonOf(content);
  if (reason) throw new Refusal(400, reason);
  return content;
}

/** 要求で届いた、付ける画像。外すなら null、変えないなら undefined。付けられない画像なら断る */
function sentImageIn({ image: url }: SheetRequest): Image | null | undefined {
  if (!url) return url === "" ? null : undefined;
  const image = imageIn(url);
  if (!image) throw misshapen();
  return image;
}

/**
 * 要求を送ったアカウントと、アドレスが指すシートの持ち主。シートがなければ owner は undefined。
 * 要求を送った人がログインしていないか、作者として扱う人でなければ断る
 */
async function editableOwnerOf(call: Call): Promise<{ account: Account; owner?: number }> {
  const { env } = call;
  const [account, access] = await Promise.all([
    accountOf(call),
    findAccess(env.DB, sheetKeyOf(call)),
  ]);
  if (access && !isAuthor(env, account, access.owner)) {
    throw new Refusal(403, "編集権限がありません。");
  }
  return { account, owner: access?.owner };
}

/** アドレスが指すシート。ないシートか、要求を送った人が作者として扱う人でなければ断る */
async function editableSheetOf(call: Call): Promise<SheetKey> {
  const key = sheetKeyOf(call);
  const { owner } = await editableOwnerOf(call);
  if (owner === undefined) throw await missing(call.env.DB, key);
  return key;
}

/** 新しいシートの入力画面を開くのに要るものを返す */
export async function openNewSheet(call: Call): Promise<Response> {
  const game = call.params.game!;
  gameNamed(game);
  const [{ playerName }, id] = await Promise.all([accountOf(call), unusedId(call.env.DB, game)]);
  return Response.json({ id, playerName } satisfies NewSheetOpening);
}

/** 保存したシートの入力画面を開くのに要るものを返す。アドレスの「?log=」は中身を開く版 */
export async function openSavedSheet(call: Call): Promise<Response> {
  const { env, params } = call;
  const game = gameNamed(params.game!);
  const savedAt = savedAtIn(call);
  const key = await editableSheetOf(call);
  const sheet = await findSheet(env.DB, key, savedAt);
  if (!sheet) throw await missing(env.DB, key, savedAt);
  const { playerName, visibility } = sheet;
  return Response.json({
    playerName,
    visibility,
    content: game.readContent(sheet.content),
    image: imageUrlOf(sheet.image),
  } satisfies SavedSheetOpening);
}

/** シートを保存する。アドレスの ID のシートがなければ、要求を送ったアカウントが持ち主のシートを作る */
export async function putSheet(call: Call): Promise<Response> {
  const { env, params } = call;
  const game = gameNamed(params.game!);
  const key = sheetKeyOf(call);
  const { account, owner } = await editableOwnerOf(call);
  if (owner === undefined && (!isSheetId(key.id) || (await isDeleted(env.DB, key)))) {
    throw await missing(env.DB, key);
  }
  const body = await bodyOf(call, readSheetRequest);
  const { zippedContent, visibility } = body;
  const author = game.listValuesOf(await contentIn(game, zippedContent));
  const others = disclosed(author, visibility.secrecy, game.openFieldNames);
  const sheet = { zippedContent, visibility, image: sentImageIn(body), listed: { author, others } };
  if (!(await saveSheet(env.DB, key, owner ?? account.id, sheet, nowInSeconds()))) {
    throw new Refusal(409, "シートを保存できませんでした。もう一度保存してください。");
  }
  return done();
}

/** シートを削除する */
export async function removeSheet(call: Call): Promise<Response> {
  const { DB } = call.env;
  const key = await editableSheetOf(call);
  if (!(await deleteSheet(DB, key))) throw await missing(DB, key);
  return done();
}

/** シートの版を、保存した順に返す。秘匿したシートなら、作者として扱う人のほかは断る */
export async function listVersions(call: Call): Promise<Response> {
  const { env } = call;
  const key = sheetKeyOf(call);
  const [account, access] = await Promise.all([findSender(call), findAccess(env.DB, key)]);
  if (!access) throw await missing(env.DB, key);
  if (isRestricted(access.secrecy, isAuthor(env, account, access.owner))) throw restricted();
  return Response.json(await versionsOf(env.DB, key));
}

/** アドレスの「?log=」が指す版に名前を付ける */
export async function putVersionName(call: Call): Promise<Response> {
  const { env } = call;
  const savedAt = savedAtIn(call);
  const key = await editableSheetOf(call);
  const { name } = await bodyOf(call, readVersionName);
  if (!isVersionName(name)) throw misshapen();
  if (savedAt === undefined || !(await nameVersion(env.DB, key, { savedAt, name }))) {
    throw versionNotFound();
  }
  return done();
}
