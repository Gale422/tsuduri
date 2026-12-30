import { gzipSync } from "node:zlib";
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { gzip } from "../../src/common/gzip";
import { changeLevel, newSheet } from "../../src/kamigakari/sheet";
import { randomLetters } from "../../src/server/random";
import type { EditedSheet, SavedSheetOpening } from "../../src/sheet/api";
import {
  admin,
  createSheet,
  deleteSheet,
  logIn,
  newId,
  other,
  owner,
  saveSheet,
  setTime,
  sheetRequest,
  visit,
} from "./site";

const sheetNamed = (name: string): EditedSheet => ({
  content: { ...newSheet(), name },
  visibility: { secrecy: "battle", listing: "" },
});

let cookie: string;
beforeEach(async () => {
  setTime(0);
  cookie = await logIn(owner);
});

const create = (sheet = sheetNamed("名")) => createSheet(cookie, sheet);
const save = (id: string, name: string, visitor = cookie) => saveSheet(visitor, id, sheetNamed(name));
const open = async (id: string) =>
  (await visit("GET", `/api/kamigakari/${id}`, cookie)).json<SavedSheetOpening>();
const sheetCount = () => env.DB.prepare("select count(*) as count from sheets").first("count");

/** シートの版の日時。ID がなければ全部のシートの版 */
const savedTimes = async (id = "") => {
  const query = env.DB.prepare(
    `select saved_at - 1800000000 as time from versions where ?1 in ('', id) order by time`,
  );
  return (await query.bind(id).all<{ time: number }>()).results.map(({ time }) => time);
};

const remove = (id: string, visitor = cookie) => deleteSheet(visitor, id);

describe("新しいシート", () => {
  it("開くのに要るものは英数字 6 文字の ID とプレイヤー名", async () => {
    const response = await visit("GET", "/api/kamigakari/new", cookie);
    expect(await response.json()).toEqual({
      id: expect.stringMatching(/^[0-9A-Za-z]{6}$/),
      playerName: "持ち主",
    });
    expect(await sheetCount()).toBe(0);
  });

  it.each([
    { title: "今あるシート", prepare: (id: string) => save(id, "名") },
    {
      title: "削除したシート",
      prepare: async (id: string) => {
        await save(id, "名");
        await remove(id);
      },
    },
  ])("$title と同じ ID は渡さない", async ({ prepare }) => {
    await prepare("AAAAAA");
    let byte = 0;
    vi.spyOn(crypto, "getRandomValues").mockImplementation((bytes) =>
      (bytes as Uint8Array<ArrayBuffer>).fill(byte++) as never,
    );
    expect(await newId(cookie)).toBe("BBBBBB");
  });

  it("最初の保存を同時に 3 回送っても、シートも版も 1 つ", async () => {
    const id = await newId(cookie);
    const responses = await Promise.all([1, 2, 3].map(() => save(id, "名")));
    expect(responses.map(({ status }) => status)).toEqual([204, 204, 204]);
    expect([await sheetCount(), await savedTimes()]).toEqual([1, [0]]);
  });

  it("持ち主は最初に保存した人で、ほかの人は同じ ID に保存できない", async () => {
    const id = await newId(cookie);
    await save(id, "名");
    expect((await save(id, "次の名", await logIn(other))).status).toBe(403);
    expect(await open(id)).toMatchObject({ playerName: "持ち主", content: { name: "名" } });
  });
});

describe("保存したシート", () => {
  it("保存した中身と閲覧可否設定と持ち主のプレイヤー名で開く", async () => {
    const sheet = sheetNamed("名");
    expect(await open(await create(sheet))).toEqual({ ...sheet, playerName: "持ち主", image: "" });
  });

  it("保存し直した中身と閲覧可否設定で開く", async () => {
    const id = await create();
    const sheet: EditedSheet = {
      ...sheetNamed("次の名"),
      visibility: { secrecy: "all", listing: "1" },
    };
    setTime(60);
    expect((await saveSheet(cookie, id, sheet)).status).toBe(204);
    expect(await open(id)).toEqual({ ...sheet, playerName: "持ち主", image: "" });
  });

  it("ユーザー名を変えると、保存し直さずにプレイヤー名が変わる", async () => {
    const id = await create();
    await visit("PUT", "/api/account/name", cookie, { playerName: "次の人" });
    expect((await open(id)).playerName).toBe("次の人");
  });

  it("今のデータ形式に合わない欄は、新しいシートの初めの値にして開く", async () => {
    const sheet = sheetNamed("名");
    const id = await create(sheet);
    const old = { ...sheet.content, kana: 1, ない欄: "値", sessions: "表でない" };
    await env.DB.prepare("update versions set content = unhex(?)")
      .bind(await gzip(JSON.stringify(old)))
      .run();
    expect(await open(id)).toEqual({ ...sheet, playerName: "持ち主", image: "" });
  });
});

describe("編集できる人", () => {
  it.each([
    { title: "持ち主", user: owner, opened: 200, changed: 204 },
    { title: "管理者", user: admin, opened: 200, changed: 204 },
    { title: "ほかの人", user: other, opened: 403, changed: 403 },
    { title: "ログインしていない人", user: undefined, opened: 401, changed: 401 },
  ])("$title が開くと $opened で保存か削除をすると $changed", async ({ user, opened, changed }) => {
    const id = await create();
    const visitor = user ? await logIn(user) : "";
    expect((await visit("GET", `/api/kamigakari/${id}`, visitor)).status).toBe(opened);
    expect((await save(id, "次の名", visitor)).status).toBe(changed);
    expect((await open(id)).content.name).toBe(changed === 204 ? "次の名" : "名");
    expect((await remove(id, visitor)).status).toBe(changed);
    expect(await sheetCount()).toBe(changed === 204 ? 0 : 1);
  });

  it("管理者が保存しても、持ち主のプレイヤー名のまま", async () => {
    const id = await create();
    await save(id, "次の名", await logIn(admin));
    expect(await open(id)).toMatchObject({ playerName: "持ち主" });
  });
});

describe("版", () => {
  it.each([
    { title: "3 秒以内の保存は、最新の版を書き換える", seconds: 3, times: [0] },
    { title: "3 秒を過ぎた保存は、版を足す", seconds: 4, times: [0, 4] },
  ])("$title", async ({ seconds, times }) => {
    const id = await create();
    setTime(seconds - 1);
    await create();
    setTime(seconds);
    await save(id, "次の名");
    expect(await savedTimes(id)).toEqual(times);
    expect((await open(id)).content.name).toBe("次の名");
  });

  it("保存の時に、名前のある版と間隔の空いた版を残して間引く", async () => {
    const id = await create();
    for (const seconds of [3000, 3700, 4700]) {
      setTime(seconds);
      await save(id, "名");
    }
    await env.DB.prepare("update versions set name = '名前' where saved_at = 1800003000").run();
    setTime(200_000);
    await save(id, "名");
    expect(await savedTimes(id)).toEqual([0, 3000, 4700, 200_000]);
  });
});

describe("シートの削除", () => {
  it("そのシートだけを、全部の版と一緒に消す", async () => {
    const id = await create();
    setTime(60);
    await save(id, "次の名");
    setTime(120);
    const rest = await create();
    expect((await remove(id)).status).toBe(204);
    expect([await sheetCount(), await savedTimes()]).toEqual([1, [120]]);
    expect((await open(rest)).content.name).toBe("名");
  });

  it.each([
    { title: "削除したシート", status: 410, reason: "削除されたシートです。" },
    { title: "ないシート", status: 404, reason: "シートが見つかりませんでした。" },
  ])("$title の削除は「$reason」と断る", async ({ status, reason }) => {
    const id = await create();
    if (status === 410) await remove(id);
    const response = await remove(status === 410 ? id : "zzzzzz");
    expect([response.status, await response.text()]).toEqual([status, reason]);
  });

  it("同時に 2 回削除しても、エラーにならない", async () => {
    const id = await create();
    const statuses = (await Promise.all([remove(id), remove(id)])).map(({ status }) => status);
    expect(statuses.toSorted()).toEqual([204, 410]);
  });
});

describe("断る保存", () => {
  const { content, visibility } = sheetNamed("次の名");
  const contentAt = (level: number) => {
    const sheet = { ...newSheet(), name: "次の名" };
    changeLevel(sheet, level);
    return sheet;
  };
  const tooMany = "シートの文字が多すぎて保存できません。文字を減らしてください。";
  const misshapen = "届いたデータの形が正しくありません。";

  // 英数字のでたらめな並びは、圧縮しても 4 分の 3 ほどにしか縮まない
  it.each([
    { title: "圧縮して 100 KB を超えない中身", memo: () => randomLetters(65_000).repeat(2), status: 204 },
    { title: "圧縮して 100 KB を超える中身", memo: () => randomLetters(45_000).repeat(3), status: 413 },
    { title: "圧縮する前が 2 MB を超えない中身", memo: () => "字".repeat(660_000), status: 204 },
    { title: "圧縮する前が 2 MB を超える中身", memo: () => "字".repeat(667_000), status: 413 },
  ])("$title の保存は $status", async ({ memo, status }) => {
    const large = { content: { ...content, memo: memo() }, visibility };
    const response = await saveSheet(cookie, await newId(cookie), large);
    expect([response.status, await response.text()]).toEqual([status, status === 413 ? tooMany : ""]);
    expect(await sheetCount()).toBe(status === 413 ? 0 : 1);
  });

  it("圧縮すると 100 KB に収まる 60 MB の中身も、大きすぎると断る", async () => {
    const zippedContent = gzipSync(new Uint8Array(60_000_000)).toString("hex");
    expect(zippedContent.length).toBeLessThan(200_000);
    const body = { zippedContent, visibility };
    const response = await visit("PUT", `/api/kamigakari/${await newId(cookie)}`, cookie, body);
    expect([response.status, await response.text()]).toEqual([413, tooMany]);
  });

  it.each([
    { title: "今のデータ形式に合わない中身", content: { ...content, ない欄: "" } },
    { title: "世界干渉LVが最大より大きい中身", content: contentAt(21) },
    { title: "名前がどれもない中身", content: { ...content, name: "" }, reason: "キャラクター名か二つ名のいずれかを入力してください。" },
  ])("保存できない中身は断る: $title", async ({ content, reason = misshapen }) => {
    const id = await create();
    const response = await saveSheet(cookie, id, { content, visibility } as EditedSheet);
    expect([response.status, await response.text()]).toEqual([400, reason]);
    expect((await open(id)).content.name).toBe("名");
    expect(await savedTimes()).toEqual([0]);
  });

  it.each([
    { title: "JSON でないもの", change: undefined },
    { title: "項目が合わないもの", change: { ない項目: "" } },
    { title: "展開できない中身", change: { zippedContent: "00ff" } },
    { title: "展開すると JSON でない中身", change: { zippedContent: gzipSync("{").toString("hex") } },
  ])("決めた形に合わない要求は断る: $title", async ({ change }) => {
    const id = await create();
    const body = change && { ...(await sheetRequest({ content, visibility })), ...change };
    const response = await visit("PUT", `/api/kamigakari/${id}`, cookie, body);
    expect([response.status, await response.text()]).toEqual([400, misshapen]);
    expect((await open(id)).content.name).toBe("名");
  });

  it("世界干渉LVが最大のシートは保存する", async () => {
    const id = await create();
    expect((await saveSheet(cookie, id, { content: contentAt(20), visibility })).status).toBe(204);
    expect((await open(id)).content).toEqual(contentAt(20));
  });

  it.each([
    { title: "ID の形でないアドレス", path: "kamigakari/none", status: 404, reason: "シートが見つかりませんでした。" },
    { title: "ないゲーム", path: "none/aB3xY9", status: 404, reason: "ゲームが見つかりませんでした。" },
    { title: "削除したシート", path: "kamigakari/AAAAAA", status: 410, reason: "削除されたシートです。" },
  ])("$title への保存は断る", async ({ path, status, reason }) => {
    await save("AAAAAA", "名");
    await remove("AAAAAA");
    const body = await sheetRequest(sheetNamed("名"));
    const response = await visit("PUT", `/api/${path}`, cookie, body);
    expect([response.status, await response.text()]).toEqual([status, reason]);
    expect([await sheetCount(), await savedTimes()]).toEqual([0, []]);
  });

  it("確かめた後に削除されたシートには、何も書かない", async () => {
    const id = await create();
    const { prepare } = env.DB;
    // 版の一覧を読む時に、ほかの要求がシートを削除したことにする
    let removal: Promise<unknown> | undefined;
    vi.spyOn(env.DB, "prepare").mockImplementation((sql) => {
      const statement = prepare.call(env.DB, sql);
      if (!sql.includes("order by saved_at")) return statement;
      return {
        bind: (...values: unknown[]) => ({
          async all() {
            const found = await statement.bind(...values).all();
            vi.mocked(env.DB.prepare).mockRestore();
            await (removal ??= remove(id));
            return found;
          },
        }),
      } as unknown as D1PreparedStatement;
    });
    expect((await save(id, "次の名")).status).toBe(409);
    expect([await sheetCount(), await savedTimes()]).toEqual([0, []]);
    expect((await save(id, "次の名")).status).toBe(410);
  });
});

it.each([
  { title: "ないシートを開くこと", method: "GET", path: "zzzzzz", reason: "シートが見つかりませんでした。" },
  { title: "受け付けない操作", method: "PATCH", path: "new", reason: "アドレスが誤っています。" },
  { title: "ID のない保存", method: "POST", path: "new", reason: "アドレスが誤っています。" },
])("$title には「$reason」と返す", async ({ method, path, reason }) => {
  const response = await visit(method, `/api/kamigakari/${path}`, cookie);
  expect([response.status, await response.text()]).toEqual([404, reason]);
});

it("返事をブラウザに残さない", async () => {
  const response = await visit("GET", `/api/kamigakari/${await create()}`, cookie);
  expect(response.headers.get("cache-control")).toBe("no-store");
});
