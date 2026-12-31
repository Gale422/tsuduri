import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AccountOpening } from "../../src/account/api";
import { newSheet } from "../../src/kamigakari/sheet";
import { isAdmin } from "../../src/server/login-routes";
import type { Account } from "../../src/server/logins";
import type { EditedSheet } from "../../src/sheet/api";
import {
  answerHuman,
  cookiesOf,
  createSheet,
  logIn,
  loginCookieOf,
  other,
  owner,
  passwordOf,
  register,
  setTime,
  tryLogin,
  visit,
} from "./site";

const minute = 60;
const day = 24 * 60 * minute;

const keptLogins = async () =>
  (await env.DB.prepare("select key_hash from logins").all<{ key_hash: string }>()).results;
const accountCount = () => env.DB.prepare("select count(*) as count from accounts").first("count");

const accountFor = (cookie: string) => visit("GET", "/api/account", cookie);
const openingFor = async (cookie: string) => (await accountFor(cookie)).json<AccountOpening>();
const isLoggedIn = async (cookie: string) => (await accountFor(cookie)).status === 200;

const post = (action: string, body: unknown) => visit("POST", `/api/account/${action}`, "", body);
const deleteAccount = (cookie: string) =>
  visit("DELETE", "/api/account", cookie, { passwordKey: passwordOf("合言葉").passwordKey });
/** 返事の状態コードと理由の文 */
const refusalOf = async (response: Response) => [response.status, await response.text()];

const wrongIdOrPassword = [403, "ID かパスワードが違います。"];
const wrongIdOrCode = [403, "ID か復旧用の番号が違います。"];
const wrongCodeOrPassword = [403, "復旧用の番号かパスワードが違います。"];
const misshapen = [400, "届いたデータの形が正しくありません。"];
const locked = [429, "パスワードを続けて間違えたので、この ID では 15 分の間ログインできません。"];

/** 返事に付いた Cookie の、名前と値と残す秒数 */
const cookieLinesOf = (response: Response) =>
  Object.entries(cookiesOf(response)).map(([name, { value, attributes }]) => [
    name,
    value,
    attributes[0],
  ]);
/** ログインの Cookie を消す返事に付く Cookie */
const clearedLogin = [
  ["login", "", "Max-Age=0"],
  ["logged-in", "", "Max-Age=0"],
];

beforeEach(() => {
  setTime(0);
});

describe("アカウントを作る", () => {
  beforeEach(() => {
    answerHuman();
  });

  it("ログインの鍵を画面から読めない Cookie に入れて、復旧用の番号を付ける", async () => {
    const response = await register("new-ID_1");
    const kept = [`Max-Age=${365 * day}`, "Path=/", "Secure", "SameSite=Lax"];
    expect(response.status).toBe(204);
    expect(cookiesOf(response)).toEqual({
      login: { value: expect.stringMatching(/^\w{32}$/), attributes: [...kept, "HttpOnly"] },
      "logged-in": { value: "1", attributes: kept },
    });
    expect(await openingFor(loginCookieOf(response))).toEqual({
      loginId: "new-ID_1",
      playerName: "",
      recoveryCode: expect.stringMatching(/^[A-HJ-NP-Z2-9]{16}$/),
    });
  });

  it("番号はアカウントごとに違う", async () => {
    const [first, second] = [await register("first"), await register("second")];
    const codes = [first, second].map(
      async (response) => (await openingFor(loginCookieOf(response))).recoveryCode,
    );
    expect(new Set(await Promise.all(codes)).size).toBe(2);
  });

  it.each(["abc", "a".repeat(32), "-_9"])("ID「%s」は使える", async (loginId) => {
    expect((await register(loginId)).status).toBe(204);
  });

  it.each([
    { title: "短い ID", body: { loginId: "ab" }, expected: misshapen },
    { title: "長い ID", body: { loginId: "a".repeat(33) }, expected: misshapen },
    { title: "ほかの文字のある ID", body: { loginId: "名前名前" }, expected: misshapen },
    { title: "短いソルト", body: { salt: "00" }, expected: misshapen },
    { title: "形の違う計算の値", body: { passwordKey: "合言葉" }, expected: misshapen },
    { title: "項目の足りない要求", body: { turnstileToken: undefined }, expected: misshapen },
    {
      title: "大文字と小文字だけが違う使われている ID",
      body: { loginId: "OWNER" },
      expected: [409, "この ID はもう使われています。"],
    },
  ])("$title は断って、何も残さない", async ({ body, expected }) => {
    await register("owner");
    const whole = { loginId: "new", ...passwordOf("合言葉"), turnstileToken: "印", ...body };
    const response = await post("register", whole);
    expect(await refusalOf(response)).toEqual(expected);
    expect(cookiesOf(response)).toEqual({});
    expect([await accountCount(), (await keptLogins()).length]).toEqual([1, 1]);
  });

  it("確かめ終えた印と秘密の鍵を Turnstile に渡して、人間かを確かめる", async () => {
    await register("owner");
    const [[url, options]] = vi.mocked(fetch).mock.calls as [[string, RequestInit]];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(JSON.parse(options.body as string)).toEqual({
      secret: "1x0000000000000000000000000000000AA",
      response: "印",
    });
  });

  it("人間かを確かめられなければ断る", async () => {
    answerHuman(false);
    expect(await refusalOf(await register("owner"))).toEqual([
      403,
      "人間かを確かめられませんでした。もう一度試してください。",
    ]);
    expect(await accountCount()).toBe(0);
  });

  it("要るサイトキーはログインせずに受け取れる", async () => {
    const response = await visit("GET", "/api/account/register");
    expect(await response.json()).toEqual({ turnstileSiteKey: "1x00000000000000000000AA" });
  });
});

describe("ソルト", () => {
  it("ID でも復旧用の番号でも、アカウントのソルトを返す", async () => {
    const { recoveryCode } = await openingFor(await logIn(owner));
    const { salt } = passwordOf("合言葉");
    for (const body of [{ loginId: "Owner" }, { recoveryCode }]) {
      expect(await (await post("salt", body)).json()).toEqual({ salt });
    }
  });

  it.each([
    { body: { loginId: "none" }, expected: wrongIdOrPassword },
    { body: { recoveryCode: "AAAA" }, expected: wrongCodeOrPassword },
    { body: {}, expected: wrongCodeOrPassword },
    { body: { loginId: 1 }, expected: misshapen },
  ])("$body には $expected と返す", async ({ body, expected }) => {
    await logIn(owner);
    expect(await refusalOf(await post("salt", body))).toEqual(expected);
  });
});

describe("ログイン", () => {
  it("大文字と小文字の違う ID でもログインして、ユーザー名を返す", async () => {
    await logIn(owner);
    const response = await tryLogin("OWNER");
    expect(await response.json()).toEqual({ playerName: "持ち主" });
    expect(await openingFor(loginCookieOf(response))).toMatchObject({ loginId: "owner" });
  });

  it.each([
    { loginId: "owner", word: "違う", expected: wrongIdOrPassword },
    { loginId: "none", word: "合言葉", expected: wrongIdOrPassword },
  ])("$loginId と「$word」は断る", async ({ loginId, word, expected }) => {
    await logIn(owner);
    const response = await tryLogin(loginId, word);
    expect(await refusalOf(response)).toEqual(expected);
    expect(cookiesOf(response)).toEqual({});
    expect(await keptLogins()).toHaveLength(1);
  });

  /** 続けて count 回、違うパスワードでログインする */
  async function mistake(count: number) {
    const refusals = [];
    for (let done = 0; done < count; done++) {
      refusals.push(await refusalOf(await tryLogin("owner", "違う")));
    }
    return refusals;
  }

  it("10 回続けて間違えると、15 分の間は、その ID だけが正しいパスワードでもログインできない", async () => {
    const cookie = await logIn(owner);
    await logIn(other);
    expect(await mistake(10)).toEqual([...Array(9).fill(wrongIdOrPassword), locked]);
    setTime(15 * minute - 1);
    expect(await refusalOf(await tryLogin("owner"))).toEqual(locked);
    expect(await isLoggedIn(cookie)).toBe(true);
    expect((await tryLogin("other")).status).toBe(200);
    setTime(15 * minute);
    expect((await tryLogin("owner")).status).toBe(200);
  });

  it("止まっている間に試しても、止まる時間は延びない", async () => {
    await logIn(owner);
    await mistake(10);
    setTime(10 * minute);
    expect(await mistake(10)).toEqual(Array(10).fill(locked));
    setTime(15 * minute);
    expect((await tryLogin("owner")).status).toBe(200);
  });

  it("正しいパスワードでログインすると、間違えた回数を数え直す", async () => {
    await logIn(owner);
    await mistake(9);
    expect((await tryLogin("owner")).status).toBe(200);
    expect(await mistake(9)).toEqual(Array(9).fill(wrongIdOrPassword));
  });

  it("40 回を同時に送っても、試せるのは 10 回だけ", async () => {
    await logIn(owner);
    const tries = Array.from({ length: 40 }, () => tryLogin("owner", "違う"));
    const statuses = (await Promise.all(tries)).map(({ status }) => status);
    expect(statuses.filter((status) => status === 403)).toHaveLength(9);
  });
});

describe("復旧用の番号", () => {
  let cookie: string;
  let others: string;
  let recoveryCode: string;
  beforeEach(async () => {
    cookie = await logIn(owner);
    ({ recoveryCode } = await openingFor(cookie));
    others = await logIn(other);
  });

  const reset = (loginId: string, code: string, word = "次の合言葉") =>
    post("reset", { loginId, recoveryCode: code, ...passwordOf(word) });

  it("ID と番号が合うかを確かめられる", async () => {
    expect((await post("check-code", { loginId: "OWNER", recoveryCode })).status).toBe(204);
  });

  it("再設定すると、そのアカウントだけの、前のパスワードと全部のログインが終わる。番号は変わらない", async () => {
    expect((await reset("owner", recoveryCode)).status).toBe(204);
    expect(await Promise.all([cookie, others].map(isLoggedIn))).toEqual([false, true]);
    expect(await refusalOf(await tryLogin("owner"))).toEqual(wrongIdOrPassword);
    const response = await tryLogin("owner", "次の合言葉");
    expect((await openingFor(loginCookieOf(response))).recoveryCode).toBe(recoveryCode);
    expect((await tryLogin("other")).status).toBe(200);
  });

  it("再設定しても、続けて間違えて止まったログインは 15 分たつまで止まったまま", async () => {
    for (let count = 0; count < 10; count++) await tryLogin("owner", "違う");
    await reset("owner", recoveryCode);
    expect(await refusalOf(await tryLogin("owner", "次の合言葉"))).toEqual(locked);
    setTime(15 * minute);
    expect((await tryLogin("owner", "次の合言葉")).status).toBe(200);
  });

  it.each([
    { title: "ほかの人の ID", loginId: "other", code: () => recoveryCode },
    { title: "違う番号", loginId: "owner", code: () => "AAAAAAAAAAAAAAAA" },
  ])("$title では何も変わらない", async ({ loginId, code }) => {
    const checked = await post("check-code", { loginId, recoveryCode: code() });
    expect(await refusalOf(checked)).toEqual(wrongIdOrCode);
    expect(await refusalOf(await reset(loginId, code()))).toEqual(wrongIdOrCode);
    expect(await isLoggedIn(cookie)).toBe(true);
    expect((await tryLogin("owner")).status).toBe(200);
  });

  it("形の違う新しいパスワードは断る", async () => {
    const body = { loginId: "owner", recoveryCode, salt: "", passwordKey: "" };
    expect(await refusalOf(await post("reset", body))).toEqual(misshapen);
    expect((await tryLogin("owner")).status).toBe(200);
  });

  it.each([
    { title: "番号とパスワードが合うと ID を返す", word: "合言葉", expected: [200, '{"loginId":"owner"}'] },
    { title: "パスワードが違うと断る", word: "違う", expected: wrongCodeOrPassword },
  ])("$title", async ({ word, expected }) => {
    const { passwordKey } = passwordOf(word);
    const response = await post("find-id", { recoveryCode, passwordKey });
    expect(await refusalOf(response)).toEqual(expected);
  });
});

it.each([
  { loginId: "admin", expected: true },
  { loginId: "OWNER", expected: true },
  { loginId: "own", expected: false },
])("管理者の ID が「admin,Owner」なら、「$loginId」が管理者かは $expected", ({ loginId, expected }) => {
  expect(isAdmin({ ADMIN_IDS: "admin,Owner" } as Env, { loginId } as Account)).toBe(expected);
});

describe("よそのサイトからの要求", () => {
  it.each<{ title: string; from: Record<string, string> }>([
    { title: "よそのサイト", from: { origin: "https://evil.test" } },
    { title: "暗号化していない同じ名前のサイト", from: { origin: "http://site.test" } },
    { title: "送り元の分からない所", from: {} },
  ])("$title からのログインは断る", async ({ from }) => {
    await logIn(owner);
    const { passwordKey } = passwordOf("合言葉");
    const response = await exports.default.fetch(
      new Request("https://site.test/api/account/login", {
        method: "POST",
        headers: from,
        body: JSON.stringify({ loginId: "owner", passwordKey }),
      }),
    );
    expect(await refusalOf(response)).toEqual([403, "ほかのサイトからは送れません。"]);
    expect(cookiesOf(response)).toEqual({});
  });
});

describe("アカウントの設定", () => {
  const rename = (cookie: string, playerName: unknown) =>
    visit("PUT", "/api/account/name", cookie, { playerName });
  const changePassword = (cookie: string, current: string, next = "次の合言葉") =>
    visit("PUT", "/api/account/password", cookie, {
      ...passwordOf(next),
      currentKey: passwordOf(current).passwordKey,
    });

  it.each(["名", "字".repeat(100), "🎲".repeat(100)])("ユーザー名を「%s」に変えられる", async (name) => {
    const cookie = await logIn(owner);
    expect((await rename(cookie, name)).status).toBe(204);
    expect((await openingFor(cookie)).playerName).toBe(name);
  });

  it.each(["", " ", " 名", "字".repeat(101), 1])("ユーザー名「%s」は断る", async (name) => {
    const cookie = await logIn(owner);
    expect(await refusalOf(await rename(cookie, name))).toEqual(misshapen);
    expect((await openingFor(cookie)).playerName).toBe("持ち主");
  });

  it("パスワードを変えると、ほかの端末だけがログアウトする", async () => {
    const [cookie, elsewhere, others] = [await logIn(owner), await logIn(owner), await logIn(other)];
    expect((await changePassword(cookie, "合言葉")).status).toBe(204);
    expect(await Promise.all([cookie, elsewhere, others].map(isLoggedIn))).toEqual([true, false, true]);
    expect((await tryLogin("owner", "次の合言葉")).status).toBe(200);
    expect(await refusalOf(await tryLogin("owner"))).toEqual(wrongIdOrPassword);
  });

  it("今のパスワードが違えば、何も変えない", async () => {
    const [cookie, elsewhere] = [await logIn(owner), await logIn(owner)];
    expect(await refusalOf(await changePassword(cookie, "違う"))).toEqual([
      403,
      "今のパスワードが違います。",
    ]);
    expect(await isLoggedIn(elsewhere)).toBe(true);
    expect((await tryLogin("owner")).status).toBe(200);
  });

  it.each([
    { title: "開くこと", request: () => accountFor("") },
    { title: "ユーザー名を変えること", request: () => rename("", "名") },
    { title: "パスワードを変えること", request: () => changePassword("", "合言葉") },
    { title: "アカウントを消すこと", request: () => deleteAccount("") },
  ])("ログインしていない人が$title は断る", async ({ request }) => {
    expect(await refusalOf(await request())).toEqual([401, "ログインしていません。"]);
  });
});

describe("アカウントの削除", () => {
  const sheet: EditedSheet = {
    content: { ...newSheet(), name: "名" },
    visibility: { secrecy: "", listing: "1" },
  };
  const statusesOf = (ids: string[]) =>
    Promise.all(ids.map(async (id) => (await visit("GET", `/kamigakari/${id}`)).status));

  it("アカウントと全部のログインと持ち主のシートを消して、ログインの Cookie も消す", async () => {
    const [cookie, elsewhere, others] = [await logIn(owner), await logIn(owner), await logIn(other)];
    const own = [await createSheet(cookie, sheet), await createSheet(cookie, sheet)];
    const rest = await createSheet(others, sheet);
    const response = await deleteAccount(cookie);
    expect(response.status).toBe(204);
    expect(cookieLinesOf(response)).toEqual(clearedLogin);
    expect(await Promise.all([cookie, elsewhere, others].map(isLoggedIn))).toEqual([false, false, true]);
    expect(await statusesOf([...own, rest])).toEqual([410, 410, 200]);
    expect([await accountCount(), (await keptLogins()).length]).toEqual([1, 1]);
    const versions = await env.DB.prepare("select id from versions").all();
    expect(versions.results).toEqual([{ id: rest }]);
    expect(await refusalOf(await tryLogin("owner"))).toEqual(wrongIdOrPassword);
  });

  it("消したアカウントの ID で、新しいアカウントを作れる", async () => {
    const cookie = await logIn(owner);
    const id = await createSheet(cookie, sheet);
    await deleteAccount(cookie);
    const next = await logIn({ loginId: "owner", playerName: "次の人" });
    expect((await openingFor(next)).playerName).toBe("次の人");
    expect(await isLoggedIn(cookie)).toBe(false);
    expect(await statusesOf([id])).toEqual([410]);
  });

  it.each([
    { title: "違うパスワード", body: { passwordKey: passwordOf("違う").passwordKey }, expected: [403, "パスワードが違います。"] },
    { title: "ほかの形の要求", body: {}, expected: misshapen },
  ])("$title では何も消さない", async ({ body, expected }) => {
    const cookie = await logIn(owner);
    const id = await createSheet(cookie, sheet);
    const response = await visit("DELETE", "/api/account", cookie, body);
    expect(await refusalOf(response)).toEqual(expected);
    expect(cookiesOf(response)).toEqual({});
    expect(await isLoggedIn(cookie)).toBe(true);
    expect(await statusesOf([id])).toEqual([200]);
  });
});

describe("ログインが続く期間", () => {
  it.each([
    { title: "365 日たつまで続く", seconds: 365 * day - 1, continues: true },
    { title: "365 日たつと切れる", seconds: 365 * day, continues: false },
  ])("$title", async ({ seconds, continues }) => {
    const cookie = await logIn(owner);
    setTime(seconds);
    expect(await isLoggedIn(cookie)).toBe(continues);
  });

  it("365 日たったログインの行は、次のログインの時に消える", async () => {
    await logIn(owner);
    setTime(365 * day);
    await logIn(owner);
    expect(await keptLogins()).toHaveLength(1);
  });

  it("表に、Cookie に置く鍵とパスワードから計算した値をそのまま書かない", async () => {
    const cookie = await logIn(owner);
    const accounts = await env.DB.prepare("select password_hash from accounts").all();
    const kept = JSON.stringify([await keptLogins(), accounts.results]);
    expect(kept).not.toContain(cookie.replace("login=", ""));
    expect(kept).not.toContain(passwordOf("合言葉").passwordKey);
  });

  it("別の端末でログインしても、前のログインが続く", async () => {
    const cookie = await logIn(owner);
    await logIn(owner);
    expect(await isLoggedIn(cookie)).toBe(true);
  });

  it.each([
    { title: "ログインしていないと断る要求", path: "/api/kamigakari/new", status: 401 },
    { title: "ないシートの版の一覧の要求", path: "/api/kamigakari/none/versions", status: 404 },
    { title: "ないシートの閲覧画面の要求", path: "/kamigakari/none", status: 404 },
    { title: "一覧の要求", path: "/api/kamigakari/list", status: 200 },
  ])("ログインの表にない鍵が付いた $title で、ログインの Cookie を消す", async ({ path, status }) => {
    const response = await visit("GET", path, "login=unknown");
    expect(response.status).toBe(status);
    expect(cookieLinesOf(response)).toEqual(clearedLogin);
  });
});

it.each([
  { title: "ゲームの画面", path: "/api/logout?game=kamigakari", next: "/kamigakari/" },
  { title: "ゲームのない画面", path: "/api/logout", next: "/" },
])("$title でログアウトすると、その端末のログインだけを終えて $next へ移る", async ({ path, next }) => {
  const cookie = await logIn(owner);
  const elsewhere = await logIn(owner);
  const response = await visit("POST", path, cookie);
  expect(response.headers.get("location")).toBe(next);
  expect(cookieLinesOf(response)).toEqual(clearedLogin);
  expect(await Promise.all([cookie, elsewhere].map(isLoggedIn))).toEqual([false, true]);
});

it("ログインの Cookie が付いていない要求では、Cookie を消さない", async () => {
  const response = await visit("PUT", "/api/kamigakari/aB3xY9");
  expect(response.status).toBe(401);
  expect(cookiesOf(response)).toEqual({});
});

it("ないゲームのログアウトの要求は断る", async () => {
  expect((await visit("POST", "/api/logout?game=none")).status).toBe(404);
});
