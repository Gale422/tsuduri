import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoginPage from "../../src/account/LoginPage.vue";
import { passwordKeyOf } from "../../src/account/password";
import { answerRequests, watchMoves } from "../requests";
import { openForm } from "./form";

const salt = "00112233445566778899aabbccddeeff";
const password = "とても長い合言葉を書いておく。";
const sendSalt = () => Response.json({ salt });

let moves: string[];
beforeEach(() => {
  document.head.replaceChildren();
  moves = watchMoves();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const kamigakari = { game: "kamigakari", gameName: "ゲームの名", rights: "", diceBot: "" };

const open = (game?: typeof kamigakari) => openForm(LoginPage, { game });

describe("ログイン", () => {
  const values = { ID: "owner", パスワード: password };

  it("受け取ったソルトで計算した値だけを送って、パスワードは送らない", async () => {
    const requests = answerRequests({
      "POST /api/account/salt": sendSalt,
      "POST /api/account/login": () => Response.json({ playerName: "遊ぶ人" }),
    });
    const { write, submit } = open();
    await write("login", values);
    await submit("login");
    const passwordKey = await passwordKeyOf(password, salt);
    expect(requests).toEqual([
      { to: "POST /api/account/salt", body: { loginId: "owner" } },
      { to: "POST /api/account/login", body: { loginId: "owner", passwordKey } },
    ]);
  });

  it.each([
    { game: kamigakari, playerName: "遊ぶ人", next: "/kamigakari/" },
    { game: undefined, playerName: "遊ぶ人", next: "/" },
    { game: kamigakari, playerName: "", next: "/account?game=kamigakari" },
    { game: undefined, playerName: "", next: "/account" },
  ])("ゲーム $game.game とユーザー名「$playerName」の時は $next へ進む", async ({ game, playerName, next }) => {
    answerRequests({
      "POST /api/account/salt": sendSalt,
      "POST /api/account/login": () => Response.json({ playerName }),
    });
    const { write, submit } = open(game);
    await write("login", values);
    await submit("login");
    expect(moves).toEqual([next]);
  });

  it("断られた理由を出して、書いた値を残す", async () => {
    const reason = "ID かパスワードが違います。";
    answerRequests({ "POST /api/account/salt": () => new Response(reason, { status: 403 }) });
    const { write, submit, problem, field } = open();
    await write("login", values);
    await submit("login");
    expect([problem("login"), moves]).toEqual([reason, []]);
    expect(field("login", "パスワード").element.value).toBe(password);
  });
});

describe("アカウントを作る", () => {
  const section = "register";
  const values = {
    ID: "new-ID_1",
    新しいパスワード: password,
    "新しいパスワード（もう一度）": password,
  };
  const siteKey = { "GET /api/account/register": () => Response.json({ turnstileSiteKey: "鍵" }) };

  beforeEach(() => {
    window.turnstile = {
      render: (_, { sitekey, callback }) => {
        callback(`${sitekey}の印`);
        return "確かめの部品";
      },
      remove: vi.fn(),
    };
  });

  it("人間かを確かめた印と一緒に送って、アカウント設定画面へ進む", async () => {
    const requests = answerRequests(siteKey);
    const { write, submit } = open(kamigakari);
    await write(section, values);
    await submit(section);
    expect(requests).toEqual([
      { to: "GET /api/account/register", body: undefined },
      {
        to: "POST /api/account/register",
        body: {
          loginId: "new-ID_1",
          salt: expect.stringMatching(/^[0-9a-f]{32}$/),
          passwordKey: expect.stringMatching(/^[0-9a-f]{64}$/),
          turnstileToken: "鍵の印",
        },
      },
    ]);
    expect(window.turnstile!.remove).toHaveBeenCalledExactlyOnceWith("確かめの部品");
    expect(moves).toEqual(["/account?game=kamigakari"]);
  });

  it.each([
    { title: "短い ID", change: { ID: "ab" } },
    { title: "長い ID", change: { ID: "a".repeat(33) } },
    { title: "使えない文字のある ID", change: { ID: "名前名前" } },
    {
      title: "14 文字のパスワード",
      change: { 新しいパスワード: "a".repeat(14), "新しいパスワード（もう一度）": "a".repeat(14) },
    },
    { title: "2 回目の違うパスワード", change: { "新しいパスワード（もう一度）": `${password}？` } },
  ])("$title では送れない", async ({ change }) => {
    const requests = answerRequests(siteKey);
    const { write, submit } = open();
    await write(section, { ...values, ...change });
    expect([await submit(section), requests]).toEqual([false, []]);
    await write(section, values);
    expect(await submit(section)).toBe(true);
  });

  it("人間かを確かめる部品は、まだなければ読み込んでから使う", async () => {
    const { turnstile } = window;
    window.turnstile = undefined;
    const requests = answerRequests(siteKey);
    const { write, submit } = open();
    await write(section, values);
    const submitted = submit(section);
    await vi.waitUntil(() => window.onTurnstileLoad);
    expect(requests).toHaveLength(1);
    window.turnstile = turnstile;
    window.onTurnstileLoad!();
    await submitted;
    expect(requests).toHaveLength(2);
  });

  it("人間かを確かめる部品を読み込めない時は、送らずに知らせる", async () => {
    window.turnstile = undefined;
    const requests = answerRequests(siteKey);
    const { write, submit, problem } = open();
    await write(section, values);
    const submitted = submit(section);
    const script = () => document.head.querySelector('script[src*="turnstile"]');
    await vi.waitUntil(script);
    script()!.dispatchEvent(new Event("error"));
    await submitted;
    expect(requests).toHaveLength(1);
    expect(problem(section)).toBe("人間かを確かめる部品を読み込めませんでした。");
  });

  it.each([
    { failure: "error-callback", expected: "人間かを確かめられませんでした（600010）。" },
    { failure: "unsupported-callback", expected: "このブラウザでは人間かを確かめられません。" },
  ] as const)("Turnstile の $failure では、送らずに「$expected」と知らせる", async ({ failure, expected }) => {
    window.turnstile!.render = (_, options) => {
      options[failure]("600010");
      return "";
    };
    const requests = answerRequests(siteKey);
    const { write, submit, problem } = open();
    await write(section, values);
    await submit(section);
    expect(requests).toHaveLength(1);
    expect([problem(section), moves]).toEqual([expected, []]);
  });
});

describe("忘れた時", () => {
  const code = "abcd-efgh jklm-npqr";
  const recoveryCode = "ABCDEFGHJKLMNPQR";

  it("復旧用の番号と ID が合うと、パスワードを再設定するリンクを出す", async () => {
    const requests = answerRequests({});
    const { write, submit, sectionOf } = open(kamigakari);
    const section = "forgotten-password";
    await write(section, { 復旧用の番号: code, ID: "owner" });
    expect(sectionOf(section).find("a").exists()).toBe(false);
    await submit(section);
    expect(requests).toEqual([
      { to: "POST /api/account/check-code", body: { loginId: "owner", recoveryCode } },
    ]);
    expect(sectionOf(section).get("a").attributes("href")).toBe(
      `/login/reset?game=kamigakari#owner/${recoveryCode}`,
    );
  });

  it("復旧用の番号とパスワードが合うと、ID を確かめるリンクを出す", async () => {
    const requests = answerRequests({
      "POST /api/account/salt": sendSalt,
      "POST /api/account/find-id": () => Response.json({ loginId: "owner" }),
    });
    const { write, submit, sectionOf } = open();
    const section = "forgotten-id";
    await write(section, { 復旧用の番号: code, パスワード: password });
    await submit(section);
    const passwordKey = await passwordKeyOf(password, salt);
    expect(requests).toEqual([
      { to: "POST /api/account/salt", body: { recoveryCode } },
      { to: "POST /api/account/find-id", body: { recoveryCode, passwordKey } },
    ]);
    expect(sectionOf(section).get("a").attributes("href")).toBe("/login/id#owner");
  });

  it.each([
    { section: "forgotten-password", label: "ID", request: "POST /api/account/check-code" },
    { section: "forgotten-id", label: "パスワード", request: "POST /api/account/salt" },
  ])("$section で断られたら、前に出したリンクを消して理由を出す", async ({ section, label, request }) => {
    const answers: Record<string, () => Response> = {
      "POST /api/account/salt": sendSalt,
      "POST /api/account/find-id": () => Response.json({ loginId: "owner" }),
    };
    answerRequests(answers);
    const { write, submit, sectionOf, problem } = open();
    await write(section, { 復旧用の番号: code, [label]: "owner" });
    await submit(section);
    expect(sectionOf(section).find("a").exists()).toBe(true);
    answers[request] = () => new Response("違います。", { status: 403 });
    await submit(section);
    expect(sectionOf(section).find("a").exists()).toBe(false);
    expect(problem(section)).toBe("違います。");
  });
});

it("送っている間は、もう一度送れない", async () => {
  const { promise, resolve } = Promise.withResolvers<Response>();
  const requests = vi.spyOn(window, "fetch").mockReturnValue(promise);
  const { write, submit, sectionOf } = open();
  await write("forgotten-password", { 復旧用の番号: "ABCD", ID: "owner" });
  const submitted = submit("forgotten-password");
  await sectionOf("forgotten-password").get("form").trigger("submit");
  resolve(new Response(null, { status: 204 }));
  await submitted;
  expect(requests).toHaveBeenCalledOnce();
});
