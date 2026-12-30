import { loginMark } from "../account/api";
import { homeUrl } from "../common/address";
import { nowInSeconds } from "./call";
import type { Call } from "./call";
import { cookie, cookieOf, hiddenCookie } from "./cookies";
import { gameNamed } from "./games";
import { endLogin, findAccount, loginSeconds } from "./logins";
import type { Account } from "./logins";
import { Refusal } from "./refusal";

const keyName = "login";

/** 要求に付いたログインの鍵。なければ undefined */
export const loginKeyOf = ({ request }: Call): string | undefined => cookieOf(request, keyName);

/** 始めたログインの鍵を置く Set-Cookie の値を、返事に付けるものに足す */
export function keepLogin({ cookies }: Call, key: string) {
  cookies.add(hiddenCookie(keyName, key, loginSeconds)).add(cookie(loginMark, "1", loginSeconds));
}

/** ログインの Cookie を消す Set-Cookie の値を、返事に付けるものに足す */
export function clearLogin({ cookies }: Call) {
  cookies.add(hiddenCookie(keyName, "", 0)).add(cookie(loginMark, "", 0));
}

/**
 * 要求を送ったアカウント。ログインしていなければ undefined。
 * 要求に付いた鍵がログインの表になければ、ログインの Cookie を消す
 */
export async function findSender(call: Call): Promise<Account | undefined> {
  const key = loginKeyOf(call);
  if (!key) return undefined;
  const account = await findAccount(call.env.DB, key, nowInSeconds());
  if (!account) clearLogin(call);
  return account;
}

/** 要求を送ったアカウント。ログインしていなければ断る */
export async function accountOf(call: Call): Promise<Account> {
  const account = await findSender(call);
  if (!account) throw new Refusal(401, "ログインしていません。");
  return account;
}

/** 管理者のアカウントか */
export const isAdmin = (env: Env, { loginId }: Account): boolean =>
  env.ADMIN_IDS.toLowerCase().split(",").includes(loginId.toLowerCase());

/**
 * ログアウトさせて、アドレスの「?game=」のゲームの一覧画面へ移す。
 * 「?game=」がなければサイトのトップページへ移し、ないゲームなら断る
 */
export async function logOut(call: Call): Promise<Response> {
  const game = call.url.searchParams.get("game");
  if (game !== null) gameNamed(game);
  const key = loginKeyOf(call);
  if (key) await endLogin(call.env.DB, key);
  clearLogin(call);
  return new Response(null, { status: 302, headers: { location: homeUrl(game ?? undefined) } });
}
