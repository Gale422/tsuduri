import type { NewPassword, RecoveryRequest, SaltRequest } from "../account/api";
import { digest } from "../common/digest";
import { loginSeconds, newLoginKey } from "./logins";
import { randomLetters } from "./random";

/** 続けて間違えるとログインを止める回数 */
const failureLimit = 10;

/** ログインを止める分数 */
export const lockingMinutes = 15;

/** 復旧用の番号の文字数と、使う文字。見間違えやすい 0 と O と 1 と I は使わない */
const recoveryCodeLength = 16;
const recoveryCodeLetters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** ログインを試した結果。合えば始めたログインの鍵とユーザー名、合わなければ理由 */
export type LoginAttempt = { key: string; playerName: string } | "合わない" | "停止中";

/** アカウントを作って now にログインを始め、鍵を返す。ログイン ID が使われていれば何もせずに undefined を返す */
export async function createAccount(
  db: D1Database,
  loginId: string,
  { salt, passwordKey }: NewPassword,
  now: number,
): Promise<string | undefined> {
  const { key, hash } = await newLoginKey();
  const recoveryCode = randomLetters(recoveryCodeLength, recoveryCodeLetters);
  const [created] = await db.batch([
    db
      .prepare(
        `insert into accounts (login_id, salt, password_hash, recovery_code) values (?, ?, ?, ?)
         on conflict do nothing`,
      )
      .bind(loginId, salt, await digest(passwordKey), recoveryCode),
    db
      .prepare(
        `insert into logins (key_hash, account, started_at)
         select ?, id, ? from accounts where login_id = ? and recovery_code = ?`,
      )
      .bind(hash, now, loginId, recoveryCode),
  ]);
  return created!.meta.changes > 0 ? key : undefined;
}

/** ログイン ID か復旧用の番号が指すアカウントのソルト。なければ undefined */
export async function findSalt(
  db: D1Database,
  { loginId, recoveryCode }: SaltRequest,
): Promise<string | undefined> {
  const salt = await db
    .prepare("select salt from accounts where login_id = ? or recovery_code = ?")
    .bind(loginId ?? null, recoveryCode ?? null)
    .first<string>("salt");
  return salt ?? undefined;
}

/**
 * パスワードから計算した値が合えば now にログインを始める。合わなければ間違えた回数に数え、上限に届くとログインを止める。
 * 止まっている間は、照合も数えることもしない
 */
export async function logIn(
  db: D1Database,
  loginId: string,
  passwordKey: string,
  now: number,
): Promise<LoginAttempt> {
  const { key, hash } = await newLoginKey();
  const passwordHash = await digest(passwordKey);
  // 照合と記録を 1 つのトランザクションにして、同時に送られても上限より多く試させない
  const results = await db.batch<{ playerName: string; lockedUntil: number }>([
    db.prepare("delete from logins where started_at <= ?").bind(now - loginSeconds),
    db
      .prepare(
        `update accounts set
           locked_until = iif(failures + 1 >= ?4, ?2 + ?5, locked_until),
           failures = iif(failures + 1 >= ?4, 0, failures + 1)
         where login_id = ?1 and locked_until <= ?2 and password_hash <> ?3`,
      )
      .bind(loginId, now, passwordHash, failureLimit, lockingMinutes * 60),
    db
      .prepare(
        `insert into logins (key_hash, account, started_at)
         select ?4, id, ?2 from accounts
         where login_id = ?1 and locked_until <= ?2 and password_hash = ?3`,
      )
      .bind(loginId, now, passwordHash, hash),
    db
      .prepare(
        `update accounts set failures = 0
         where failures > 0 and id = (select account from logins where key_hash = ?)`,
      )
      .bind(hash),
    db
      .prepare(
        `select player_name as playerName, locked_until as lockedUntil
         from accounts where login_id = ?`,
      )
      .bind(loginId),
  ]);
  const account = results[4]!.results[0];
  if (!account) return "合わない";
  if (results[2]!.meta.changes > 0) return { key, playerName: account.playerName };
  return account.lockedUntil > now ? "停止中" : "合わない";
}

/** ログイン ID と復旧用の番号が、同じアカウントのものか */
export async function isRecoverable(
  db: D1Database,
  { loginId, recoveryCode }: RecoveryRequest,
): Promise<boolean> {
  const row = await db
    .prepare("select 1 from accounts where login_id = ? and recovery_code = ?")
    .bind(loginId, recoveryCode)
    .first();
  return row !== null;
}

/**
 * ログイン ID と復旧用の番号が同じアカウントのものなら、パスワードを替えて true を返す。
 * アカウントのログインは全部終える
 */
export async function resetPassword(
  db: D1Database,
  { loginId, recoveryCode }: RecoveryRequest,
  { salt, passwordKey }: NewPassword,
): Promise<boolean> {
  const [, changed] = await db.batch([
    db
      .prepare(
        `delete from logins
         where account = (select id from accounts where login_id = ? and recovery_code = ?)`,
      )
      .bind(loginId, recoveryCode),
    db
      .prepare(
        `update accounts set salt = ?, password_hash = ?
         where login_id = ? and recovery_code = ?`,
      )
      .bind(salt, await digest(passwordKey), loginId, recoveryCode),
  ]);
  return changed!.meta.changes > 0;
}

/** 復旧用の番号とパスワードから計算した値が合うアカウントの、ログイン ID。なければ undefined */
export async function findLoginId(
  db: D1Database,
  recoveryCode: string,
  passwordKey: string,
): Promise<string | undefined> {
  const loginId = await db
    .prepare("select login_id from accounts where recovery_code = ? and password_hash = ?")
    .bind(recoveryCode, await digest(passwordKey))
    .first<string>("login_id");
  return loginId ?? undefined;
}

/** アカウントの復旧用の番号 */
export async function recoveryCodeOf(db: D1Database, id: number): Promise<string> {
  const code = await db
    .prepare("select recovery_code from accounts where id = ?")
    .bind(id)
    .first<string>("recovery_code");
  return code!;
}

/** アカウントのユーザー名を替える */
export async function renameAccount(db: D1Database, id: number, playerName: string) {
  await db.prepare("update accounts set player_name = ? where id = ?").bind(playerName, id).run();
}

/**
 * 今のパスワードから計算した currentKey が合えば、パスワードを替えて true を返す。
 * アカウントのログインのうち、鍵が loginKey のもののほかを終える
 */
export async function changePassword(
  db: D1Database,
  id: number,
  currentKey: string,
  { salt, passwordKey }: NewPassword,
  loginKey: string,
): Promise<boolean> {
  const [changed] = await db.batch([
    db
      .prepare(
        "update accounts set salt = ?, password_hash = ? where id = ? and password_hash = ?",
      )
      .bind(salt, await digest(passwordKey), id, await digest(currentKey)),
    db
      .prepare(
        `delete from logins where key_hash <> ?
         and account = (select id from accounts where id = ? and salt = ?)`,
      )
      .bind(await digest(loginKey), id, salt),
  ]);
  return changed!.meta.changes > 0;
}

/**
 * パスワードから計算した値が合えば、アカウントを消して true を返す。
 * アカウントのログインと、持ち主のシートも全部消して、シートの ID だけを残す
 */
export async function deleteAccount(
  db: D1Database,
  id: number,
  passwordKey: string,
): Promise<boolean> {
  const passwordHash = await digest(passwordKey);
  const [, deleted] = await db.batch([
    db
      .prepare(
        `insert into deleted_sheets select game, id from sheets
         where owner = (select id from accounts where id = ? and password_hash = ?)`,
      )
      .bind(id, passwordHash),
    db.prepare("delete from accounts where id = ? and password_hash = ?").bind(id, passwordHash),
  ]);
  return deleted!.meta.changes > 0;
}
