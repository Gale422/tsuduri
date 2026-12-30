import { request } from "../common/request";
import type {
  AccountOpening,
  FindIdRequest,
  LoginRequest,
  LoginResponse,
  NewPassword,
  PasswordRequest,
  RecoveryRequest,
  RegisterRequest,
  ResetRequest,
  SaltRequest,
} from "./api";
import { newPasswordOf, passwordKeyOf } from "./password";

// どの処理も、サーバーに断られるか通信に失敗すると、画面に出す理由を message に持つ例外を投げる

const post = (path: string, body: unknown) => request("POST", `account/${path}`, body);

/** アカウントのソルトを受け取って、パスワードから照合に使う値を計算する */
async function keyFor(account: SaltRequest, password: string): Promise<string> {
  const { salt } = (await (await post("salt", account)).json()) as Pick<NewPassword, "salt">;
  return passwordKeyOf(password, salt);
}

/** アカウントを作る時に人間かを確かめる、Turnstile のサイトキーを受け取る */
export async function turnstileSiteKey(): Promise<string> {
  const response = await request("GET", "account/register");
  return ((await response.json()) as { turnstileSiteKey: string }).turnstileSiteKey;
}

/** アカウントを作ってログインする。turnstileToken は人間かを確かめ終えた印 */
export async function register(loginId: string, password: string, turnstileToken: string) {
  const newPassword = await newPasswordOf(password);
  await post("register", { ...newPassword, loginId, turnstileToken } satisfies RegisterRequest);
}

/** ログインして、ユーザー名を返す。まだ決めていなければ空の文字列を返す */
export async function logIn(loginId: string, password: string): Promise<string> {
  const passwordKey = await keyFor({ loginId }, password);
  const response = await post("login", { loginId, passwordKey } satisfies LoginRequest);
  return ((await response.json()) as LoginResponse).playerName;
}

/** ログイン ID と復旧用の番号が合うかを確かめる。合わなければ例外を投げる */
export async function checkRecovery(recovery: RecoveryRequest) {
  await post("check-code", recovery);
}

/** 復旧用の番号でパスワードを再設定する */
export async function resetPassword(recovery: RecoveryRequest, password: string) {
  const newPassword = await newPasswordOf(password);
  await post("reset", { ...recovery, ...newPassword } satisfies ResetRequest);
}

/** 復旧用の番号とパスワードが合うアカウントのログイン ID を受け取る */
export async function findLoginId(recoveryCode: string, password: string): Promise<string> {
  const passwordKey = await keyFor({ recoveryCode }, password);
  const response = await post("find-id", { recoveryCode, passwordKey } satisfies FindIdRequest);
  return ((await response.json()) as { loginId: string }).loginId;
}

/** アカウント設定画面を開くのに要るものを受け取る */
export async function openAccount(): Promise<AccountOpening> {
  return (await request("GET", "account")).json();
}

/** ユーザー名を替える */
export async function renameAccount(playerName: string) {
  await request("PUT", "account/name", { playerName });
}

/** ログイン中のアカウントのパスワードを替える */
export async function changePassword(loginId: string, current: string, next: string) {
  const [currentKey, newPassword] = await Promise.all([
    keyFor({ loginId }, current),
    newPasswordOf(next),
  ]);
  await request("PUT", "account/password", {
    ...newPassword,
    currentKey,
  } satisfies PasswordRequest);
}

/** ログイン中のアカウントを、持ち主のシートと一緒に消す */
export async function deleteAccount(loginId: string, password: string) {
  await request("DELETE", "account", { passwordKey: await keyFor({ loginId }, password) });
}
