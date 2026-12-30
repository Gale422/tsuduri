import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { newSheet } from "../src/kamigakari/sheet";

beforeEach(() => {
  vi.resetModules();
  document.body.innerHTML = '<div id="app"></div>';
});

/** サーバーが answer を返す時に path を開いて、送った要求の先を返す */
async function open(path: string, answer: Response) {
  const requests = vi.spyOn(window, "fetch").mockResolvedValue(answer);
  history.replaceState(null, "", path);
  await import("../src/main");
  await flushPromises();
  return requests.mock.calls.map(([url, options]) => `${options?.method} ${url}`);
}

const textOf = (selector: string) => document.querySelector(selector)?.textContent.trim();

const savedSheet = {
  playerName: "遊ぶ人",
  content: { ...newSheet(), name: "保存した名" },
  visibility: { secrecy: "", listing: "1" },
  image: "/api/images/x",
};

it.each([
  {
    title: "新しいシート",
    path: "/kamigakari/new",
    request: "GET /api/kamigakari/new",
    answer: { playerName: "遊ぶ人", id: "zZ9yX8" },
    name: "（名称未入力）",
    pageTitle: "新規作成 - tsuduri",
    notice: undefined,
  },
  {
    title: "保存したシート",
    path: "/kamigakari/aB3xY9/edit",
    request: "GET /api/kamigakari/aB3xY9",
    answer: savedSheet,
    name: "保存した名",
    pageTitle: "編集：保存した名 - tsuduri",
    notice: undefined,
  },
  {
    title: "書式のある二つ名だけのシート",
    path: "/kamigakari/aB3xY9/edit",
    request: "GET /api/kamigakari/aB3xY9",
    answer: { ...savedSheet, content: { ...newSheet(), epithet: "**二つ名**" } },
    name: "“**二つ名**”",
    pageTitle: "編集：“二つ名” - tsuduri",
    notice: undefined,
  },
  {
    title: "過去の版",
    path: "/kamigakari/aB3xY9/edit?log=2026-12-23-21-53-09",
    request: "GET /api/kamigakari/aB3xY9?log=2026-12-23-21-53-09",
    answer: savedSheet,
    name: "保存した名",
    pageTitle: "編集：保存した名 - tsuduri",
    notice: "2026-12-23 21:53 時点のバックアップデータから編集しています。",
  },
])("$title の入力画面を開く", async ({ path, request, answer, name, pageTitle, notice }) => {
  expect(await open(path, Response.json(answer))).toEqual([request]);
  expect(document.title).toBe(pageTitle);
  expect(textOf("header .name")).toBe(name);
  expect(textOf("#name .player")).toBe("遊ぶ人");
  expect(textOf(".banner")).toBe(notice);
  expect(document.querySelector("#image img")?.getAttribute("src")).toBe(
    "image" in answer ? answer.image : undefined,
  );
});

it("複製のアドレスは、元のシートを写した新しいシートの入力画面を開く", async () => {
  const answers = [{ playerName: "写す人", id: "zZ9yX8" }, { ...savedSheet, image: "" }];
  vi.spyOn(window, "fetch");
  for (const answer of answers) vi.mocked(fetch).mockResolvedValueOnce(Response.json(answer));
  expect(await open("/kamigakari/aB3xY9/copy", new Response())).toEqual([
    "GET /api/kamigakari/new",
    "GET /api/kamigakari/aB3xY9",
  ]);
  expect(document.title).toBe("新規作成 - tsuduri");
  expect(textOf("header .name")).toBe("保存した名");
  expect(textOf("#name .player")).toBe("写す人");
});

describe("閲覧画面のアドレス", () => {
  const opening = {
    playerName: "遊ぶ人",
    secrecy: "",
    version: { savedAt: 0, name: "" },
    content: savedSheet.content,
    image: "",
    isAuthor: false,
    isPast: false,
  };

  it.each([
    { title: "シートの中身", embedded: opening, selector: "h1", text: "保存した名" },
    {
      title: "開けない理由",
      embedded: { reason: "シートが見つかりませんでした。" },
      selector: "main p",
      text: "シートが見つかりませんでした。",
    },
  ])("HTML に書き入れてある$title を、要求を送らずに出す", async ({ embedded, selector, text }) => {
    const element = document.createElement("script");
    element.type = "application/json";
    element.id = "opening";
    element.textContent = JSON.stringify(embedded);
    document.body.append(element);
    expect(await open("/kamigakari/aB3xY9", new Response())).toEqual([]);
    expect(textOf(selector)).toBe(text);
  });
});

it.each([
  { path: "/kamigakari/", request: "GET /api/kamigakari/list?" },
  { path: "/kamigakari", request: "GET /api/kamigakari/list?" },
  { path: "/kamigakari/?mylist=1", request: "GET /api/kamigakari/list?mylist=1" },
])("$path は一覧画面を開く", async ({ path, request }) => {
  const common = { id: "aB3xY9", player: "遊ぶ人", savedAt: 0, unlisted: false };
  const answer = [{ ...common, values: { name: "保存した名" } }];
  expect(await open(path, Response.json(answer))).toEqual([request]);
  expect(textOf("tbody .sheet")).toBe("保存した名");
});

it("書式の説明の画面は、要求を送らずに、書式と使える欄を出す", async () => {
  expect(await open("/kamigakari/help", new Response())).toEqual([]);
  expect(document.title).toBe("テキスト装飾・整形ルール - tsuduri");
  expect(textOf("main dt")).toBe("太字");
  expect(textOf("main p")).toContain("有効な欄：収支履歴／容姿・経歴・その他メモ／履歴（自由記入）");
});

it("ブラウザが残していた画面が「戻る」で出た時は、中身を消す", async () => {
  await open("/kamigakari/aB3xY9/edit", Response.json(savedSheet));
  dispatchEvent(Object.assign(new Event("pageshow"), { persisted: false }));
  expect(textOf("#name .player")).toBe("遊ぶ人");
  dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
  expect(document.body.textContent).toBe("");
});

describe("サイトのトップページ", () => {
  it("ゲームの一覧画面へのリンクと、ライセンス画面を新しいタブで開くリンクを並べる", async () => {
    expect(await open("/", new Response())).toEqual([]);
    const links = [...document.querySelectorAll<HTMLAnchorElement>("main a")];
    expect(links.map((link) => [link.textContent, link.getAttribute("href"), link.target])).toEqual([
      ["神我狩", "/kamigakari/", ""],
      ["ライセンス", "/licenses", "_blank"],
    ]);
  });

  it("サイトにあるゲームのカードの後に、「作成中」のハンコを付けた作成中のゲームのカードを並べる", async () => {
    await open("/", new Response());
    const cards = [...document.querySelectorAll("main .card")].map((card) => [
      card.firstChild!.textContent!.trim(),
      card.querySelector("svg")?.getAttribute("aria-label"),
    ]);
    expect(cards).toEqual([
      ["神我狩", undefined],
      ["サタスペ", "作成中"],
      ["クトゥルフ(6版)", "作成中"],
    ]);
  });
});

describe("どのゲームにも属さない画面", () => {
  const account = { loginId: "owner", playerName: "遊ぶ人", recoveryCode: "ABCDEFGHJKLMNPQR" };

  it.each([
    { path: "/login", requests: [], title: "ログイン", text: "ログイン" },
    { path: "/login/reset#owner/ABCD", requests: [], title: "パスワードの再設定", text: "再設定する" },
    { path: "/login/id#owner", requests: [], title: "ID の確認", text: "あなたの ID は owner です。" },
    {
      path: "/account?game=kamigakari",
      requests: ["GET /api/account"],
      title: "アカウント設定",
      text: "ABCD-EFGH-JKLM-NPQR",
    },
    {
      path: "/licenses",
      requests: ["undefined /licenses.json"],
      title: "ライセンス",
      text: "著作権の行",
    },
  ])("$path は「$title」の画面を開く", async ({ path, requests, title, text }) => {
    const answer = path === "/licenses" ? [{ name: "部品", text: "著作権の行" }] : account;
    expect(await open(path, Response.json(answer))).toEqual(requests);
    expect(document.title).toBe(`${title} - tsuduri`);
    expect(textOf("main")).toContain(text);
  });

  it.each(["/login", "/login/reset", "/login/id", "/account"])(
    "ゲームから開いた %s も、ヘッダーではサイトの名前のすぐ下に出す",
    async (path) => {
      await open(`${path}?game=kamigakari#owner`, Response.json(account));
      const places = [...document.querySelectorAll("header .place")];
      expect(places.map((place) => place.textContent)).toEqual(["tsuduri", expect.any(String)]);
      expect(places[1]?.tagName).toBe("H1");
    },
  );

  it.each([
    { search: "?game=kamigakari", next: "/login?game=kamigakari" },
    { search: "?game=none", next: "/login" },
    { search: "", next: "/login" },
  ])("「$search」のゲームを、ログイン画面へ戻る先 $next に引き継ぐ", async ({ search, next }) => {
    await open(`/login/id${search}#owner`, new Response());
    expect(document.querySelector("main a")?.getAttribute("href")).toBe(next);
  });
});

it.each(["/kamigakari/none", "/none", "/login/none"])("%s では、ページが見つからないと出す", async (path) => {
  expect(await open(path, new Response())).toEqual([]);
  expect(textOf("main p")).toBe("ページが見つかりませんでした。");
});

describe("開けない時は、理由を出す", () => {
  const loggedOut = { reason: "ログインしていません。", status: 401 };

  it.each([
    { path: "/kamigakari/aB3xY9/edit", ...loggedOut, link: "/login?game=kamigakari" },
    { path: "/account?game=kamigakari", ...loggedOut, link: "/login?game=kamigakari" },
    { path: "/account", ...loggedOut, link: "/login" },
    {
      path: "/kamigakari/aB3xY9/edit",
      reason: "編集権限がありません。",
      status: 403,
      link: undefined,
    },
  ])("$path の「$reason」のリンクの先は $link", async ({ path, reason, status, link }) => {
    await open(path, new Response(reason, { status }));
    expect(textOf("main p")).toBe(reason);
    expect(document.querySelector("main a")?.getAttribute("href")).toBe(link);
  });
});
