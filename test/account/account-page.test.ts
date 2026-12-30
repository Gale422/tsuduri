import { flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AccountPage from "../../src/account/AccountPage.vue";
import { passwordKeyOf } from "../../src/account/password";
import ResetPage from "../../src/account/ResetPage.vue";
import { headerItems, textsIn } from "../texts";
import { answerRequests, watchMoves } from "../requests";
import { openForm } from "./form";

const salt = "00112233445566778899aabbccddeeff";
const [current, next] = ["今まで使っていた長い合言葉です", "これから使う新しい長い合言葉です"];
const newPassword = { 新しいパスワード: next, "新しいパスワード（もう一度）": next };

let moves: string[];
beforeEach(() => {
  moves = watchMoves();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const game = { game: "kamigakari", gameName: "ゲームの名", rights: "", diceBot: "" };

function open(playerName = "遊ぶ人", toGame: typeof game | null = game) {
  const opening = { loginId: "owner", playerName, recoveryCode: "ABCDEFGHJKLMNPQR" };
  const form = openForm(AccountPage, { opening, game: toGame ?? undefined });
  return { ...form, notice: () => form.page.get('[role="status"]').text() };
}

describe("ヘッダー", () => {
  beforeEach(() => (document.cookie = "logged-in=1"));
  afterEach(() => (document.cookie = "logged-in=; Max-Age=0"));

  it.each([
    {
      title: "ゲームから開いた時",
      game,
      address: "/account?game=kamigakari",
      header: [
        "tsuduri /",
        "アカウント設定",
        "マイリスト /kamigakari/?mylist=1",
        "アカウント",
        "ログアウト",
        "ダークモード",
      ],
      logout: "/api/logout?game=kamigakari",
    },
    {
      title: "ゲームなしで開いた時",
      game: null,
      address: "/account",
      header: ["tsuduri /", "アカウント設定", "アカウント", "ログアウト", "ダークモード"],
      logout: "/api/logout",
    },
  ])("$title は $header", ({ game, address, header, logout }) => {
    vi.stubGlobal("location", new URL(address, location.href));
    const { page } = open("遊ぶ人", game);
    expect(headerItems(page)).toEqual(header);
    expect(page.get("header form").attributes("action")).toBe(logout);
    expect(page.get("header a:not([href])").attributes("aria-disabled")).toBe("true");
  });
});

describe("復旧用の番号", () => {
  it("4 文字ずつ区切って、控え方と合わせて出す", () => {
    const { page } = open();
    expect(page.get("#recovery-code b").text()).toBe("ABCD-EFGH-JKLM-NPQR");
    expect(textsIn(page, "#recovery-code li")).toEqual([
      "見間違えやすいので、写真ではなくメモ帳などに文字のまま保存してください。",
      "保存した番号が、この画面の番号と同じかを確かめてください。",
    ]);
  });

  it.each([
    { title: "写せたら", write: async () => {}, expected: "番号を写しました。" },
    {
      title: "写せなければ",
      write: async () => Promise.reject(new Error()),
      expected: "番号を写せませんでした。番号を選んで写してください。",
    },
  ])("「番号を写す」で$title、「$expected」と知らせる", async ({ write, expected }) => {
    const writeText = vi.fn<(text: string) => Promise<void>>(write);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { page, notice } = open();
    await page.get("#recovery-code button").trigger("click");
    await flushPromises();
    expect(writeText).toHaveBeenCalledExactlyOnceWith("ABCD-EFGH-JKLM-NPQR");
    expect(notice()).toBe(expected);
  });
});

describe("ユーザー名", () => {
  const section = "player-name";

  it("プレイヤー名としてシートと一覧に出ることを知らせる", () => {
    expect(textsIn(open().page, `#${section} .note`)).toEqual([
      "この名前が、プレイヤー名としてシートと一覧に出ます。",
    ]);
  });

  it.each([
    { title: "初めて決める", before: "", game, next: ["/kamigakari/"] },
    { title: "ゲームなしで初めて決める", before: "", game: null, next: ["/"] },
    { title: "変える", before: "前の名", game, next: [] },
  ])("$title と、前後の空白を除いて送って、進む先は $next", async ({ before, game, next }) => {
    const requests = answerRequests({});
    const { write, submit, field } = open(before, game);
    await write(section, { ユーザー名: " 次の 名 " });
    await submit(section);
    expect(requests).toEqual([{ to: "PUT /api/account/name", body: { playerName: "次の 名" } }]);
    expect(field(section, "ユーザー名").element.value).toBe("次の 名");
    expect(moves).toEqual(next);
  });

  it("空白だけの名前は、送らずに断る", async () => {
    const requests = answerRequests({});
    const { write, submit, field } = open();
    await write(section, { ユーザー名: "　 " });
    expect(await submit(section)).toBe(false);
    expect(field(section, "ユーザー名").element.validationMessage).toBe(
      "ユーザー名を入力してください。",
    );
    expect(requests).toEqual([]);
  });
});

describe("パスワードを変える", () => {
  const section = "password";
  const values = { 今のパスワード: current, ...newPassword };

  it("今のパスワードと新しいパスワードから計算した値を送って、欄を空に戻す", async () => {
    const requests = answerRequests({ "POST /api/account/salt": () => Response.json({ salt }) });
    const { write, submit, sectionOf, notice } = open();
    await write(section, values);
    await submit(section);
    const [, { to, body }] = requests as [unknown, { to: string; body: Record<string, string> }];
    expect(to).toBe("PUT /api/account/password");
    expect(body).toEqual({
      currentKey: await passwordKeyOf(current, salt),
      salt: expect.stringMatching(/^[0-9a-f]{32}$/),
      passwordKey: await passwordKeyOf(next, body.salt!),
    });
    expect(body.salt).not.toBe(salt);
    const kept = sectionOf(section).findAll<HTMLInputElement>('input[type="password"]');
    expect(kept.map(({ element }) => element.value)).toEqual(["", "", ""]);
    expect(notice()).toBe("パスワードを変えました。ほかの端末はログアウトしました。");
  });

  it("断られたら理由を出して、書いた値を残す", async () => {
    answerRequests({
      "POST /api/account/salt": () => Response.json({ salt }),
      "PUT /api/account/password": () => new Response("違います。", { status: 403 }),
    });
    const { write, submit, problem, field } = open();
    await write(section, values);
    await submit(section);
    expect(problem(section)).toBe("違います。");
    expect(field(section, "今のパスワード").element.value).toBe(current);
  });
});

describe("アカウントの削除", () => {
  const section = "deletion";
  const deletion = "DELETE /api/account";

  it.each([
    { title: "ゲームから開いた時", game, next: ["/kamigakari/"] },
    { title: "ゲームなしで開いた時", game: null, next: ["/"] },
  ])("パスワードから計算した値を送る。$title に進む先は $next", async ({ game, next }) => {
    const requests = answerRequests({ "POST /api/account/salt": () => Response.json({ salt }) });
    const { write, submit } = open("遊ぶ人", game);
    expect(await submit(section)).toBe(false);
    await write(section, { パスワード: current });
    await submit(section);
    const passwordKey = await passwordKeyOf(current, salt);
    expect(requests.slice(1)).toEqual([{ to: deletion, body: { passwordKey } }]);
    expect(moves).toEqual(next);
  });

  it("断られたら理由を出して、画面に残る", async () => {
    answerRequests({
      "POST /api/account/salt": () => Response.json({ salt }),
      [deletion]: () => new Response("違います。", { status: 403 }),
    });
    const { write, submit, problem } = open();
    await write(section, { パスワード: current });
    await submit(section);
    expect(problem(section)).toBe("違います。");
    expect(moves).toEqual([]);
  });
});

it("再設定する画面は、新しいパスワードから計算した値を送って、ログイン画面へ進む", async () => {
  const requests = answerRequests({});
  const recovery = { loginId: "owner", recoveryCode: "ABCDEFGHJKLMNPQR" };
  const { write, submit } = openForm(ResetPage, { ...recovery, game });
  await write("reset", newPassword);
  await submit("reset");
  const [{ to, body }] = requests as [{ to: string; body: Record<string, string> }];
  expect(to).toBe("POST /api/account/reset");
  expect(body).toEqual({
    ...recovery,
    salt: expect.any(String),
    passwordKey: await passwordKeyOf(next, body.salt!),
  });
  expect(moves).toEqual(["/login?game=kamigakari"]);
});
