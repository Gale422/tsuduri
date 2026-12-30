import { createScheduledController } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { newSheet } from "../../src/kamigakari/sheet";
import site from "../../src/server/index";
import type { EditedSheet, SavedSheetOpening, ViewOpening } from "../../src/sheet/api";
import type { Secrecy } from "../../src/sheet/visibility";
import {
  createSheet,
  deleteSheet,
  logIn,
  newId,
  other,
  owner,
  saveSheet,
  setTime,
  visit,
} from "./site";

/** size バイトの中身を、MIME の型 type の画像とした data: の URL */
const dataUrl = (size: number, type = "image/webp", fill = 1) =>
  `data:${type};base64,${new Uint8Array(size).fill(fill).toBase64()}`;

const sheetNamed = (name: string, secrecy: Secrecy = ""): EditedSheet => ({
  content: { ...newSheet(), name },
  visibility: { secrecy, listing: "1" },
});

let cookie: string;
beforeEach(async () => {
  cookie = await logIn(owner);
});

/** image を付けた新しいシートを保存して、ID を返す */
const create = (image?: string, secrecy?: Secrecy) =>
  createSheet(cookie, sheetNamed("名", secrecy), image);

const save = (id: string, image?: string, visitor = cookie) =>
  saveSheet(visitor, id, sheetNamed("名"), image);

/** シートの画像の URL */
async function imageOf(id: string) {
  const response = await visit("GET", `/api/kamigakari/${id}`, cookie);
  return (await response.json<SavedSheetOpening>()).image;
}

/** 残っている画像の数 */
const imageCount = () => env.DB.prepare("select count(*) as count from images").first("count");

const sheetCount = () => env.DB.prepare("select count(*) as count from sheets").first("count");

describe("画像の付け外し", () => {
  it.each(["image/webp", "image/jpeg", "image/png"])(
    "新しいシートと一緒に送った %s の画像を、中身のまま返す",
    async (type) => {
      const url = await imageOf(await create(dataUrl(3, type)));
      expect(url).toMatch(/^\/api\/images\/[0-9A-Za-z]{22}$/);
      const response = await visit("GET", url);
      expect(response.headers.get("content-type")).toBe(type);
      expect(response.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
      expect([...(await response.bytes())]).toEqual([1, 1, 1]);
    },
  );

  it("画像を送らない保存では、今の画像のまま", async () => {
    const id = await create(dataUrl(1));
    const before = await imageOf(id);
    expect((await save(id)).status).toBe(204);
    expect(await imageOf(id)).toBe(before);
  });

  it("付け替えると、新しい画像の URL になる", async () => {
    const id = await create(dataUrl(1));
    const before = await imageOf(id);
    expect((await save(id, dataUrl(2))).status).toBe(204);
    const after = await imageOf(id);
    expect(after).not.toBe(before);
    expect((await (await visit("GET", after)).bytes()).length).toBe(2);
  });

  it("空の文字列を送ると、画像を外す", async () => {
    const id = await create(dataUrl(1));
    expect((await save(id, "")).status).toBe(204);
    expect(await imageOf(id)).toBe("");
  });

  it("編集できない人は外せない", async () => {
    const id = await create(dataUrl(1));
    const before = await imageOf(id);
    expect((await save(id, "", await logIn(other))).status).toBe(403);
    expect(await imageOf(id)).toBe(before);
  });
});

describe("受け付ける画像", () => {
  it("上限の 200 KB の画像は保存する", async () => {
    const url = await imageOf(await create(dataUrl(200_000)));
    expect((await (await visit("GET", url)).bytes()).length).toBe(200_000);
  });

  it.each([
    { title: "200 KB を超える画像", image: dataUrl(200_001) },
    { title: "決めた形式でない画像", image: dataUrl(1, "image/svg+xml") },
    { title: "中身の書き方が違うもの", image: "data:image/webp;base64,画像" },
  ])("決めた形に合わない画像を付けたシートは保存しない: $title", async ({ image }) => {
    const id = await create(dataUrl(1));
    const before = await imageOf(id);
    for (const target of [await newId(cookie), id]) {
      const response = await saveSheet(cookie, target, sheetNamed("次の名"), image);
      expect([response.status, await response.text()]).toEqual([
        400,
        "届いたデータの形が正しくありません。",
      ]);
    }
    expect([await imageOf(id), await imageCount(), await sheetCount()]).toEqual([before, 1, 1]);
  });

  it("中身が大きすぎて断るシートの画像は、保存しない", async () => {
    const noise = crypto.getRandomValues(new Uint8Array(60_000)).toHex() + "x".repeat(10);
    const long = { ...newSheet(), name: "名", memo: noise + noise.split("").toReversed().join("") };
    const sheet = { ...sheetNamed("名"), content: long };
    expect((await saveSheet(cookie, await newId(cookie), sheet, dataUrl(1))).status).toBe(413);
    expect(await imageCount()).toBe(0);
  });
});

it.each(["versions", "images"])(
  "保存の途中で %s の表に書けなければ、シートも画像も元のまま",
  async (table) => {
    const logged = vi.spyOn(console, "error").mockReturnValue();
    const id = await create(dataUrl(1));
    const before = await imageOf(id);
    await env.DB.exec(`alter table ${table} rename column content to other`);
    const responses = [await save(await newId(cookie), dataUrl(1)), await save(id, dataUrl(2))];
    expect(responses.map(({ status }) => status)).toEqual([500, 500]);
    expect(logged).toHaveBeenCalledTimes(responses.length);
    await env.DB.exec(`alter table ${table} rename column other to content`);
    expect([await imageOf(id), await imageCount(), await sheetCount()]).toEqual([before, 1, 1]);
  },
);

describe("1 日 1 回の片付け", () => {
  /** seconds 秒後に画像を付けたシートを保存して、ID と画像の URL を返す */
  async function createAt(seconds: number) {
    setTime(seconds);
    const id = await create(dataUrl(1));
    return { id, url: await imageOf(id) };
  }

  /** 保存した日時から 1 日後の片付けをして、urls のうち残った画像の URL を返す */
  async function leftAfterCleaning(urls: string[]) {
    setTime(86_400);
    await site.scheduled(createScheduledController(), env);
    const left = [];
    for (const url of urls) if ((await visit("GET", url)).ok) left.push(url);
    return left;
  }

  it("保存から 1 日以上たっていて、どのシートも使っていない画像だけを、まとめて消す", async () => {
    const [removed, replaced, used] = [await createAt(0), await createAt(0), await createAt(0)];
    const recent = await createAt(1);
    await save(removed.id, "");
    await save(replaced.id, dataUrl(2));
    await save(recent.id, "");
    const urls = [removed, replaced, used, recent].map(({ url }) => url);
    expect(await leftAfterCleaning(urls)).toEqual([used.url, recent.url]);
  });

  it("シートを削除すると、そのシートの画像だけを消す", async () => {
    const [removed, rest] = [await createAt(0), await createAt(0)];
    await deleteSheet(cookie, removed.id);
    expect(await leftAfterCleaning([removed.url, rest.url])).toEqual([rest.url]);
  });
});

describe("閲覧画面に渡す画像", () => {
  /** 閲覧画面の HTML に書き入れた画像の URL と、アドレスを貼った先に出す画像の URL */
  async function openPage(id: string, visitor: string, query = "") {
    const html = await (await visit("GET", `/kamigakari/${id}${query}`, visitor)).text();
    const json = /id="opening">(.*?)<\/script>/s.exec(html)![1]!;
    const preview = /<meta property="og:image" content="(.*?)">/.exec(html)?.[1];
    return { image: (JSON.parse(json) as ViewOpening).image, preview };
  }

  it.each([
    { secrecy: "", viewer: "ほかの人", query: "", shown: true },
    { secrecy: "battle", viewer: "ほかの人", query: "", shown: true },
    { secrecy: "all", viewer: "ほかの人", query: "", shown: false },
    { secrecy: "all", viewer: "持ち主", query: "", shown: true },
    { secrecy: "all", viewer: "持ち主", query: "?check-view", shown: false },
  ] as const)(
    "「$secrecy」のシートの「$query」を $viewer が開くと、渡すかは $shown",
    async ({ secrecy, viewer, query, shown }) => {
      const id = await create(dataUrl(1), secrecy);
      const url = await imageOf(id);
      expect(await openPage(id, viewer === "持ち主" ? cookie : "", query)).toEqual(
        shown
          ? { image: url, preview: `https://site.test${url}` }
          : { image: "", preview: undefined },
      );
    },
  );

  it("過去の版でも、今の画像を渡す", async () => {
    setTime(0);
    const id = await create();
    setTime(60);
    await save(id, dataUrl(1));
    const { image } = await openPage(id, "", "?log=2027-01-15-17-00-00");
    expect(image).toBe(await imageOf(id));
  });
});

it("ない画像は 404 で断って、ブラウザに残さない", async () => {
  const response = await visit("GET", "/api/images/none");
  expect([response.status, response.headers.get("cache-control")]).toEqual([404, "no-store"]);
});
