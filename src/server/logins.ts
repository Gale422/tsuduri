import { digest } from "../common/digest";
import { randomLetters } from "./random";

/** ログインしているアカウント。まだ決めていないユーザー名は空の文字列 */
export interface Account {
  id: number;
  loginId: string;
  playerName: string;
}

/** ログインが続く秒数 */
export const loginSeconds = 365 * 24 * 60 * 60;

/** 新しいログインの鍵と、その SHA-256 を作る */
export async function newLoginKey(): Promise<{ key: string; hash: string }> {
  const key = randomLetters(32);
  return { key, hash: await digest(key) };
}

/** 鍵で続いているログインを終える。続いていなければ何もしない */
export async function endLogin(db: D1Database, key: string) {
  await db
    .prepare("delete from logins where key_hash = ?")
    .bind(await digest(key))
    .run();
}

/** 鍵で続いているログインのアカウント。続いていなければ undefined */
export async function findAccount(
  db: D1Database,
  key: string,
  now: number,
): Promise<Account | undefined> {
  const account = await db
    .prepare(
      `select accounts.id, login_id as loginId, player_name as playerName
       from logins join accounts on accounts.id = account where key_hash = ? and started_at > ?`,
    )
    .bind(await digest(key), now - loginSeconds)
    .first<Account>();
  return account ?? undefined;
}
