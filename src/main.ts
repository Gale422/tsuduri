import "./style.css";
import { createApp } from "vue";
import type { App } from "vue";
import { loginUrl } from "./account/login";
import { openAccount } from "./account/storage";
import type { License } from "./common/license";
import { RequestError } from "./common/request";
import "./components/dark-mode";
import { gamePages } from "./game-pages";
import { games, isGame } from "./games";
import type { GameKey } from "./games";
import MessagePage from "./MessagePage.vue";
import type { ViewOpening, ViewRefusal } from "./sheet/api";
import { copySheet, reopenSheet, startNewSheet } from "./sheet/edit-opening";
import type { EditOpening } from "./sheet/edit-opening";
import { sheetIdPattern } from "./sheet/sheet-id";
import { openList } from "./sheet/storage";

const notFound = "ページが見つかりませんでした。";

/** ゲームの一覧画面を作る */
async function gamesPage() {
  const { default: GamesPage } = await import("./GamesPage.vue");
  return createApp(GamesPage);
}

/** アドレスの「?」からの条件に合うシートの一覧画面を作る */
async function listPage(game: GameKey) {
  const query = new URLSearchParams(location.search);
  const [{ page }, opening] = await Promise.all([gamePages[game].list(), openList(game, query)]);
  return createApp(page, { opening, query });
}

/** 入力画面を作る */
async function editPage(game: GameKey, start: Promise<EditOpening>) {
  const [{ page, gameData }, opening] = await Promise.all([gamePages[game].edit(), start]);
  return createApp(page, { ...gameData, ...opening });
}

/** HTML に書き入れてある中身から、ID が指すシートの閲覧画面を作る */
async function viewPage(game: GameKey, id: string) {
  const json = document.getElementById("opening")?.textContent;
  if (!json) throw new Error(notFound);
  const opening = JSON.parse(json) as ViewOpening | ViewRefusal;
  if ("reason" in opening) throw new Error(opening.reason);

  const { page, gameData } = await gamePages[game].view();
  return createApp(page, { ...gameData, id, opening });
}

/** 書式の説明の画面を作る */
async function helpPage(game: GameKey) {
  const { page } = await gamePages[game].help();
  return createApp(page);
}

/** 略した名前が name のゲーム。ないゲームなら undefined */
const gameNamed = (name: string | null) => games.find(({ game }) => game === name);

/** アドレスの「?game=」が指すゲーム。ないゲームなら undefined */
const gameInQuery = () => gameNamed(new URLSearchParams(location.search).get("game"));

/** アドレスの「#」の後ろを「/」で区切った値 */
const valuesInHash = () => location.hash.slice(1).split("/");

async function loginPage() {
  const { default: LoginPage } = await import("./account/LoginPage.vue");
  return createApp(LoginPage, { game: gameInQuery() });
}

/** 「#ログイン ID/復旧用の番号」のアカウントの、パスワードを再設定する画面を作る */
async function resetPage() {
  const [loginId = "", recoveryCode = ""] = valuesInHash();
  const { default: ResetPage } = await import("./account/ResetPage.vue");
  return createApp(ResetPage, { loginId, recoveryCode, game: gameInQuery() });
}

/** 「#ログイン ID」を出す画面を作る */
async function loginIdPage() {
  const [loginId = ""] = valuesInHash();
  const { default: LoginIdPage } = await import("./account/LoginIdPage.vue");
  return createApp(LoginIdPage, { loginId, game: gameInQuery() });
}

async function accountPage() {
  const [{ default: AccountPage }, opening] = await Promise.all([
    import("./account/AccountPage.vue"),
    openAccount(),
  ]);
  return createApp(AccountPage, { opening, game: gameInQuery() });
}

async function licensesPage() {
  const [{ default: LicensesPage }, response] = await Promise.all([
    import("./LicensesPage.vue"),
    fetch("/licenses.json"),
  ]);
  return createApp(LicensesPage, { licenses: (await response.json()) as License[] });
}

/** パスから引く、どのゲームにも属さない画面を作る処理 */
const sitePages: Readonly<Record<string, () => Promise<App>>> = {
  "/": gamesPage,
  "/login": loginPage,
  "/login/reset": resetPage,
  "/login/id": loginIdPage,
  "/account": accountPage,
  "/licenses": licensesPage,
};

/** ゲームのアドレスより後ろのパスの形ごとの、画面を作る処理。パスの中の組を渡し、いちばん上の合うものを使う */
const pagesInGame: [RegExp, (game: GameKey, ...parts: string[]) => Promise<App>][] = [
  [/^\/?$/, listPage],
  [/^\/new$/, (game) => editPage(game, startNewSheet(game))],
  [/^\/help$/, helpPage],
  [/^\/([^/]+)$/, viewPage],
  [
    new RegExp(`^/(${sheetIdPattern})/edit$`),
    (game, id) => editPage(game, reopenSheet(game, id, location.search)),
  ],
  [
    new RegExp(`^/(${sheetIdPattern})/copy$`),
    (game, id) => editPage(game, copySheet(game, id, location.search)),
  ],
];

/** パスが指す画面を作る。ない画面なら例外を投げる */
async function pageAt(pathname: string): Promise<App> {
  const sitePage = sitePages[pathname];
  if (sitePage) return sitePage();
  const [, game = "", rest = ""] = /^\/([^/]*)(.*)$/.exec(pathname) ?? [];
  if (isGame(game)) {
    for (const [pattern, open] of pagesInGame) {
      const found = pattern.exec(rest);
      if (found) return open(game, ...found.slice(1));
    }
  }
  throw new Error(notFound);
}

/** パスが指す画面を開けない理由を出す画面を作る。ログインすれば開ける画面なら、ログインのリンクも出す */
function refusalPage(pathname: string, error: Error): App {
  const needsLogin = error instanceof RequestError && error.status === 401;
  const [, first = ""] = pathname.split("/");
  const game = gameNamed(first);
  const returnTo = game ?? gameInQuery();
  return createApp(MessagePage, {
    message: error.message,
    link: needsLogin ? { text: "ログイン", url: loginUrl(returnTo?.game) } : undefined,
    game,
    returnTo,
  });
}

const { pathname } = location;
const page = await pageAt(pathname).catch((error: Error) => refusalPage(pathname, error));
page.mount("#app");

// ログアウトした後にブラウザの「戻る」で前の画面がそのまま出ても、中身を見せずに読み込み直す
addEventListener("pageshow", ({ persisted }) => {
  if (!persisted) return;
  page.unmount();
  location.reload();
});
