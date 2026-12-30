import {
  checkRecovery,
  openAccount,
  openRegistration,
  putPassword,
  putPlayerName,
  putRecoveredPassword,
  register,
  removeAccount,
  sendLoginId,
  sendSalt,
  startLogin,
} from "./account-routes";
import { nowInSeconds } from "./call";
import type { Call } from "./call";
import { addCookies } from "./cookies";
import { openImage } from "./image-routes";
import { deleteUnusedImages } from "./images";
import { openList } from "./list-routes";
import { logOut } from "./login-routes";
import { openJson, openPalette } from "./output-routes";
import { Refusal } from "./refusal";
import {
  listVersions,
  openNewSheet,
  openSavedSheet,
  putSheet,
  putVersionName,
  removeSheet,
} from "./sheet-routes";
import { openHtml, openView, viewRefusalPage } from "./view-route";

type Handler = (call: Call) => Response | Promise<Response>;

const route = (method: string, pathname: string, handle: Handler) => ({
  method,
  pattern: new URLPattern({ pathname }),
  handle,
});

/** 処理の途中で投げられた例外を、断る理由にする。断るために投げたものでなければ記録に残す */
function refusalOf(error: unknown): Refusal {
  if (error instanceof Refusal) return error;
  // Cloudflare の記録には、例外だけを渡すと投げた場所しか残らないので、理由の文も渡す
  console.error(String(error), error);
  return new Refusal(500, "サーバーでエラーが発生しました。");
}

/** handle の返事を、どのサイトのページからも読めるようにする。断る返事は、理由を入れた JSON にする */
const openToAllSites =
  (handle: Handler): Handler =>
  async (call) => {
    const response = await Promise.try(handle, call).catch((error) => {
      const { status, message } = refusalOf(error);
      return Response.json({ result: "error", message, data: null }, { status });
    });
    response.headers.set("access-control-allow-origin", "*");
    return response;
  };

/** 受け付ける要求。先に当たったものが受ける */
const routes = [
  route("GET", "/api/account", openAccount),
  route("DELETE", "/api/account", removeAccount),
  route("PUT", "/api/account/name", putPlayerName),
  route("PUT", "/api/account/password", putPassword),
  route("GET", "/api/account/register", openRegistration),
  route("POST", "/api/account/register", register),
  route("POST", "/api/account/salt", sendSalt),
  route("POST", "/api/account/login", startLogin),
  route("POST", "/api/account/check-code", checkRecovery),
  route("POST", "/api/account/reset", putRecoveredPassword),
  route("POST", "/api/account/find-id", sendLoginId),
  route("POST", "/api/logout", logOut),
  route("GET", "/api/images/:id", openToAllSites(openImage)),
  route("GET", "/api/:game/list", openList),
  route("GET", "/api/:game/new", openNewSheet),
  route("GET", "/api/:game/:id", openSavedSheet),
  route("PUT", "/api/:game/:id", putSheet),
  route("DELETE", "/api/:game/:id", removeSheet),
  route("GET", "/api/:game/:id/versions", listVersions),
  route("PUT", "/api/:game/:id/versions", putVersionName),
  route("GET", "/api/:game/:id/json", openToAllSites(openJson)),
  route("GET", "/api/:game/:id/palette", openToAllSites(openPalette)),
  route("GET", "/api/:game/:id/html", openToAllSites(openHtml)),
  route("GET", "/:game/:id", openView),
];

/** 要求に当たる処理を呼ぶ。当たるものがなければ断る。cookies には、返事に付ける Set-Cookie の値が足される */
function handle(request: Request, env: Env, cookies: Set<string>): Response | Promise<Response> {
  const url = new URL(request.url);
  for (const { method, pattern, handle } of routes) {
    const match = method === request.method && pattern.exec(url);
    if (!match) continue;
    // よそのサイトのページが、見た人のブラウザから送らせたログインや変更を断る
    if (method !== "GET" && request.headers.get("origin") !== url.origin) {
      throw new Refusal(403, "ほかのサイトからは送れません。");
    }
    return handle({ request, env, url, params: match.pathname.groups, cookies });
  }
  throw new Refusal(404, "アドレスが誤っています。");
}

/** request の処理の途中で投げられた例外を返事にする。データの要求には理由の文だけを、画面の要求には理由を出す画面を返す */
async function responseOf(request: Request, env: Env, error: unknown): Promise<Response> {
  const { status, message } = refusalOf(error);
  const url = new URL(request.url);
  return url.pathname.startsWith("/api/")
    ? new Response(message, { status })
    : viewRefusalPage({ env, url }, message, status);
}

/** 保存してからこの秒数たった画像だけを片付ける */
const keptSeconds = 24 * 60 * 60;

export default {
  async fetch(request, env) {
    const cookies = new Set<string>();
    const response = await Promise.try(handle, request, env, cookies).catch((error) =>
      responseOf(request, env, error),
    );
    addCookies(response.headers, cookies);
    // 残し方を決めていない返事は見る人で変わるので、ブラウザに残さない
    if (!response.headers.has("cache-control")) response.headers.set("cache-control", "no-store");
    return response;
  },

  async scheduled(_controller, env) {
    await deleteUnusedImages(env.DB, nowInSeconds() - keptSeconds);
  },
} satisfies ExportedHandler<Env>;
