import { exports } from "cloudflare:workers";
import { vi } from "vitest";
import type { NewPassword } from "../../src/account/api";
import { gzip } from "../../src/common/gzip";
import type { EditedSheet, NewSheetOpening, SheetRequest } from "../../src/sheet/api";

/** テストで使うアカウント。admin は管理者 */
export interface User {
  loginId: string;
  playerName: string;
}

export const owner: User = { loginId: "owner", playerName: "持ち主" };
export const other: User = { loginId: "other", playerName: "ほかの名" };
export const admin: User = { loginId: "admin", playerName: "管理者" };

const origin = "https://site.test";

/** サイトに要求を送る。body は JSON にする */
export function visit(method: string, path: string, cookie = "", body?: unknown) {
  return exports.default.fetch(
    new Request(origin + path, {
      method,
      headers: { cookie, origin },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "manual",
    }),
  );
}

/** 返事の Set-Cookie を、名前から値と属性を引けるようにしたもの */
export function cookiesOf(response: Response) {
  return Object.fromEntries(
    response.headers.getSetCookie().map((line) => {
      const [pair, ...attributes] = line.split("; ");
      const [name, value] = pair!.split("=");
      return [name!, { value: value!, attributes }];
    }),
  );
}

/** Turnstile の返事を差し替える。human は人間と確かめられるか */
export function answerHuman(human = true) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const { pathname } = new URL(input instanceof Request ? input.url : input);
    if (pathname.endsWith("/siteverify")) return Response.json({ success: human });
    throw new Error(`返事を決めていない要求: ${pathname}`);
  });
}

/** 文字列から決まる、新しいパスワードを照合するもの。ブラウザの計算の代わり */
export function passwordOf(word: string): NewPassword {
  const hex = new TextEncoder().encode(word).toHex();
  return { salt: hex.padEnd(32, "0").slice(0, 32), passwordKey: hex.padEnd(64, "1").slice(0, 64) };
}

const post = (action: string, body: unknown) => visit("POST", `/api/account/${action}`, "", body);

export const register = (loginId: string, word = "合言葉") =>
  post("register", { loginId, ...passwordOf(word), turnstileToken: "印" });

export const tryLogin = (loginId: string, word = "合言葉") =>
  post("login", { loginId, passwordKey: passwordOf(word).passwordKey });

/** ログインの返事から、続く要求に付ける Cookie を取り出す */
export const loginCookieOf = (response: Response) => `login=${cookiesOf(response).login!.value}`;

/** user がログインして、続く要求に付ける Cookie を返す。アカウントがなければ作る */
export async function logIn({ loginId, playerName }: User): Promise<string> {
  const loggedIn = await tryLogin(loginId);
  if (loggedIn.ok) return loginCookieOf(loggedIn);
  const answers = answerHuman();
  const cookie = loginCookieOf(await register(loginId));
  answers.mockRestore();
  await visit("PUT", "/api/account/name", cookie, { playerName });
  return cookie;
}

const viewers = { 持ち主: owner, 管理者: admin, ほかの人: other, ログインしていない人: undefined };

/** シートを見る人。持ち主は owner のアカウントの人 */
export type Viewer = keyof typeof viewers;

/** 作者として扱う人 */
export const authors: readonly Viewer[] = ["持ち主", "管理者"];

/** 作者として扱わない人 */
export const rest: readonly Viewer[] = ["ほかの人", "ログインしていない人"];

/** 見る人が要求に付ける Cookie。ログインしていない人なら空の文字列 */
export async function cookieOf(viewer: Viewer): Promise<string> {
  const user = viewers[viewer];
  return user ? logIn(user) : "";
}

/** 画面の HTML に書き入れてある中身 */
export const openingIn = (html: string): unknown =>
  JSON.parse(/<script type="application\/json" id="opening">(.*?)<\/script>/s.exec(html)![1]!);

/** 編集したシートの、保存で送る形 */
export const sheetRequest = async (
  { content, visibility }: EditedSheet,
  image?: string,
): Promise<SheetRequest> => ({
  zippedContent: await gzip(JSON.stringify(content)),
  visibility,
  ...(image !== undefined && { image }),
});

/** cookie でログインしている人の新しいシートの ID を受け取る */
export async function newId(cookie: string): Promise<string> {
  const response = await visit("GET", "/api/kamigakari/new", cookie);
  return (await response.json<NewSheetOpening>()).id;
}

/** ID のシートを保存する */
export const saveSheet = async (
  cookie: string,
  id: string,
  sheet: EditedSheet,
  image?: string,
): Promise<Response> =>
  visit("PUT", `/api/kamigakari/${id}`, cookie, await sheetRequest(sheet, image));

/** cookie でログインしている人の新しいシートを保存して、ID を返す */
export async function createSheet(
  cookie: string,
  sheet: EditedSheet,
  image?: string,
): Promise<string> {
  const id = await newId(cookie);
  const response = await saveSheet(cookie, id, sheet, image);
  if (!response.ok) throw new Error(await response.text());
  return id;
}

/** ID のシートを削除する */
export const deleteSheet = (cookie: string, id: string): Promise<Response> =>
  visit("DELETE", `/api/kamigakari/${id}`, cookie);

/** 今の日時を、基準から seconds 秒後にする */
export function setTime(seconds: number) {
  vi.useFakeTimers({ toFake: ["Date"], now: (1_800_000_000 + seconds) * 1000 });
}
