import type { CommonListValues } from "../sheet/list";
import { sheetIdLength } from "../sheet/sheet-id";
import type { Version } from "../sheet/versions";
import type { Secrecy, Visibility } from "../sheet/visibility";
import { gunzip } from "./gzip";
import { insertImage, newImageId } from "./images";
import type { Image } from "./images";
import { randomLetters } from "./random";
import { versionsToThin } from "./versions";

/** シート 1 枚を指すもの */
export interface SheetKey {
  game: string;
  id: string;
}

/** シート 1 枚の一覧の値。author は作者として扱う人に、others はほかの人に見せる */
export interface ListedValues {
  author: CommonListValues;
  others: Partial<CommonListValues>;
}

/** 保存するシート */
export interface SheetToSave {
  /** 中身の JSON を gzip で縮めて、16 進の文字にしたもの */
  zippedContent: string;
  visibility: Visibility;
  /** 新しく付ける画像。画像を使わないなら null、保存済みのシートの画像のままなら undefined */
  image: Image | null | undefined;
  listed: ListedValues;
}

/** 保存したシートの版 1 つ。content は保存した時のデータ形式のまま */
export interface SavedSheet {
  /** 持ち主のアカウント */
  owner: number;
  playerName: string;
  /** シートの今の閲覧可否設定 */
  visibility: Visibility;
  /** シートが今使う画像の ID。なければ null */
  image: string | null;
  version: Version;
  content: unknown;
}

/** 最新の版からこの秒数以内の保存は、版を足さずに最新の版を書き換える */
const overwritingSeconds = 3;

/** 今あるシートにも削除したシートにも使っていない、シートの ID を作る */
export async function unusedId(db: D1Database, game: string): Promise<string> {
  for (;;) {
    const id = randomLetters(sheetIdLength);
    const used = await db
      .prepare(
        `select 1 from sheets where game = ?1 and id = ?2
         union all select 1 from deleted_sheets where game = ?1 and id = ?2`,
      )
      .bind(game, id)
      .first();
    if (!used) return id;
  }
}

/**
 * アカウント owner が持ち主のシートを now に保存して、古い版を間引く。シートがなければ作る。
 * 削除したシートか、持ち主の違うシートなら、何も書かずに false を返す
 */
export async function saveSheet(
  db: D1Database,
  key: SheetKey,
  owner: number,
  { zippedContent, visibility: { secrecy, listing }, image, listed }: SheetToSave,
  now: number,
): Promise<boolean> {
  const { game, id } = key;
  const versions = await versionsOf(db, key);
  const thinned = versionsToThin(versions, now).map(({ savedAt }) => savedAt);
  const imageId = image ? newImageId() : null;
  const [saved] = await db.batch([
    db
      .prepare(
        `insert into sheets
           (game, id, owner, secrecy, listing, image, saved_at, author_values, other_values)
         select ?1, ?2, ?3, ?4, ?5, ?6, coalesce(max(saved_at), ?8), ?10, ?11 from versions
         where game = ?1 and id = ?2 and saved_at >= ?8 - ?9
         having not exists (select 1 from deleted_sheets where game = ?1 and id = ?2)
         on conflict do update set
           secrecy = excluded.secrecy, listing = excluded.listing,
           image = iif(?7, excluded.image, image), saved_at = excluded.saved_at,
           author_values = excluded.author_values, other_values = excluded.other_values
         where owner = excluded.owner`,
      )
      .bind(
        game,
        id,
        owner,
        secrecy,
        listing,
        imageId,
        Number(image !== undefined),
        now,
        overwritingSeconds,
        JSON.stringify(listed.author),
        JSON.stringify(listed.others),
      ),
    db
      .prepare(
        `insert into versions (game, id, saved_at, content)
         select game, id, saved_at, unhex(?4) from sheets where game = ?1 and id = ?2 and owner = ?3
         on conflict do update set content = excluded.content`,
      )
      .bind(game, id, owner, zippedContent),
    db
      .prepare(
        `delete from versions where game = ? and id = ? and name = ''
         and saved_at in (select value from json_each(?))`,
      )
      .bind(game, id, JSON.stringify(thinned)),
    ...(image && imageId ? [insertImage(db, imageId, image, now)] : []),
  ]);
  return saved!.meta.changes > 0;
}

/** シートを全部の版と一緒に消して、ID だけを残す。シートがなければ false を返す */
export async function deleteSheet(db: D1Database, { game, id }: SheetKey): Promise<boolean> {
  const [kept] = await db.batch([
    db
      .prepare("insert into deleted_sheets select game, id from sheets where game = ? and id = ?")
      .bind(game, id),
    db.prepare("delete from sheets where game = ? and id = ?").bind(game, id),
  ]);
  return kept!.meta.changes > 0;
}

/** シートの持ち主のアカウントと秘匿の範囲。シートがなければ undefined */
export async function findAccess(
  db: D1Database,
  { game, id }: SheetKey,
): Promise<{ owner: number; secrecy: Secrecy } | undefined> {
  const access = await db
    .prepare("select owner, secrecy from sheets where game = ? and id = ?")
    .bind(game, id)
    .first<{ owner: number; secrecy: Secrecy }>();
  return access ?? undefined;
}

/** 削除したシートか */
export async function isDeleted(db: D1Database, { game, id }: SheetKey): Promise<boolean> {
  const row = await db
    .prepare("select 1 from deleted_sheets where game = ? and id = ?")
    .bind(game, id)
    .first();
  return row !== null;
}

/** 保存したシートの、savedAt に保存した版を読む。savedAt がなければ最新の版を読む。版がなければ undefined */
export async function findSheet(
  db: D1Database,
  { game, id }: SheetKey,
  savedAt?: number,
): Promise<SavedSheet | undefined> {
  const row = await db
    .prepare(
      `select owner, player_name as playerName, secrecy, listing, image,
         versions.saved_at as savedAt, name, hex(content) as zippedContent
       from sheets join accounts on accounts.id = owner
         join versions on versions.game = sheets.game and versions.id = sheets.id
       where sheets.game = ?1 and sheets.id = ?2
         and versions.saved_at = coalesce(?3, sheets.saved_at)`,
    )
    .bind(game, id, savedAt ?? null)
    .first<
      Pick<SavedSheet, "owner" | "playerName" | "image"> &
        Visibility &
        Version & { zippedContent: string }
    >();
  if (!row) return undefined;
  const { owner, playerName, secrecy, listing, image, name, zippedContent } = row;
  return {
    owner,
    playerName,
    visibility: { secrecy, listing },
    image,
    version: { savedAt: row.savedAt, name },
    content: JSON.parse(gunzip(zippedContent)!),
  };
}

/** シートの版を、保存した順に並べる */
export async function versionsOf(db: D1Database, { game, id }: SheetKey): Promise<Version[]> {
  const { results } = await db
    .prepare(
      "select saved_at as savedAt, name from versions where game = ? and id = ? order by saved_at",
    )
    .bind(game, id)
    .all<Version>();
  return results;
}

/** savedAt に保存した版に名前を付ける。空の文字列なら名前を消す。版がなければ false を返す */
export async function nameVersion(
  db: D1Database,
  { game, id }: SheetKey,
  { savedAt, name }: Version,
): Promise<boolean> {
  const { meta } = await db
    .prepare("update versions set name = ? where game = ? and id = ? and saved_at = ?")
    .bind(name, game, id, savedAt)
    .run();
  return meta.changes > 0;
}
