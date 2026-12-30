import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sheetOutput } from "../../src/kamigakari/output";
import { newSheet } from "../../src/kamigakari/sheet";
import type { SheetContent } from "../../src/kamigakari/sheet";
import type { SavedSheetOpening, ViewOpening } from "../../src/sheet/api";
import { sheetJsonOf } from "../../src/sheet/output";
import type { Visibility } from "../../src/sheet/visibility";
import { placeOf } from "../kamigakari/talent-places";
import {
  authors,
  cookieOf,
  createSheet,
  deleteSheet,
  logIn,
  openingIn,
  owner,
  rest,
  saveSheet,
  setTime,
  visit,
} from "./site";

const image = `data:image/webp;base64,${new Uint8Array([1, 2, 3]).toBase64()}`;
const shown: Visibility = { secrecy: "", listing: "1" };
const contentOf = (name = "名"): SheetContent => ({
  ...newSheet(),
  name,
  memo: "前\n//隠す\n後",
  transactions: "//剣::-500",
  talentCandidates: [placeOf("候補")],
});

let ownerCookie: string;
beforeEach(async () => {
  setTime(0);
  ownerCookie = await logIn(owner);
});

const create = (visibility = shown, sentImage?: string) =>
  createSheet(ownerCookie, { content: contentOf(), visibility }, sentImage);

/** シートの出力の JSON の API の返事 */
async function openJson(path: string, cookie = "") {
  const response = await visit("GET", `/api/${path}`, cookie);
  return {
    status: response.status,
    readableFrom: response.headers.get("access-control-allow-origin"),
    json: await response.json<Record<string, unknown>>(),
  };
}

/** ほかの人に渡す時に変わる欄 */
const changedForOthers = { memo: "前\n\n後", transactions: "//::-500", talentCandidates: [] };

describe("シートの出力の JSON", () => {
  it.each([
    { secrecy: "", to: authors, changed: {} },
    { secrecy: "", to: rest, changed: changedForOthers },
    { secrecy: "battle", to: authors, changed: {} },
    { secrecy: "all", to: authors, changed: {} },
  ] as const)("「$secrecy」のシートを $to に返す", async ({ secrecy, to, changed }) => {
    const visibility: Visibility = { secrecy, listing: "" };
    const id = await create(visibility);
    for (const viewer of to) {
      expect(await openJson(`kamigakari/${id}/json`, await cookieOf(viewer))).toEqual({
        status: 200,
        readableFrom: "*",
        json: {
          ...sheetJsonOf(sheetOutput, {
            game: "kamigakari",
            playerName: "持ち主",
            visibility,
            content: { ...contentOf(), ...changed },
          }),
          sheetURL: `https://site.test/kamigakari/${id}`,
        },
      });
    }
  });

  it("画像のあるシートは、画像の URL も返す", async () => {
    const id = await create(shown, image);
    const response = await visit("GET", `/api/kamigakari/${id}`, ownerCookie);
    const { image: path } = await response.json<SavedSheetOpening>();
    const { json } = await openJson(`kamigakari/${id}/json`);
    expect(json.imageURL).toBe(`https://site.test${path}`);
  });

  it("「?log=」の版を返して、「callback」が付いていても JSON のまま返す", async () => {
    const id = await create();
    setTime(60);
    await saveSheet(ownerCookie, id, { content: contentOf("次の名"), visibility: shown });
    const names = [];
    for (const query of ["", "?log=2027-01-15-17-00-00", "?callback=f"]) {
      names.push((await openJson(`kamigakari/${id}/json${query}`)).json.characterName);
    }
    expect(names).toEqual(["次の名", "名", "次の名"]);
  });

  it("過去の版でも、今の秘匿の範囲で断る", async () => {
    const id = await create();
    setTime(60);
    const visibility: Visibility = { secrecy: "battle", listing: "1" };
    await saveSheet(ownerCookie, id, { content: contentOf(), visibility });
    const { status } = await openJson(`kamigakari/${id}/json?log=2027-01-15-17-00-00`);
    expect(status).toBe(403);
  });
});

describe("シートのチャットパレットの文", () => {
  const paletteOf = (palette: string): SheetContent => {
    const content = contentOf();
    Object.assign(content.unit, { palette });
    return content;
  };
  const createWith = (palette: string) =>
    createSheet(ownerCookie, { content: paletteOf(palette), visibility: shown });

  it.each([
    { query: "", text: "後の{体力}\n\n//体力=0" },
    { query: "?log=2027-01-15-17-00-00", text: "前の{敏捷}\n\n//敏捷=0" },
    { query: "?tool=bcdice&propertiesall=0", text: "後の{体力}\n\n//体力=0" },
  ])("「$query」を付けると、文の中で使っている変数を付けた「$text」を返す", async ({ query, text }) => {
    const id = await createWith("前の{敏捷}");
    setTime(60);
    await saveSheet(ownerCookie, id, { content: paletteOf("後の{体力}"), visibility: shown });
    const response = await visit("GET", `/api/kamigakari/${id}/palette${query}`);
    expect([
      response.status,
      response.headers.get("access-control-allow-origin"),
      response.headers.get("content-type")?.toLowerCase(),
      await response.text(),
    ]).toEqual([200, "*", "text/plain;charset=utf-8", text]);
  });

  it("「?propertiesall=1」を付けると、変数を全部付ける", async () => {
    const id = await createWith("一");
    const response = await visit("GET", `/api/kamigakari/${id}/palette?propertiesall=1`);
    const lines = (await response.text()).split("\n");
    expect(lines.slice(0, 4)).toEqual(["一", "", "//世界干渉LV=1", "//体力=0"]);
  });
});

describe("保存する HTML", () => {
  async function openHtml(path: string, cookie = "") {
    const response = await visit("GET", `/api/kamigakari/${path}`, cookie);
    const html = await response.text();
    return {
      html,
      about: [
        response.status,
        response.headers.get("access-control-allow-origin"),
        response.headers.get("content-type"),
      ],
      noindex: html.includes('<meta name="robots" content="noindex">'),
      title: /<title>(.*?)<\/title>/s.exec(html)![1],
      opening: openingIn(html) as ViewOpening<SheetContent>,
    };
  }

  it("中身と画像とプログラムと使用許諾を 1 つに入れて、ほかのファイルを読み込まない", async () => {
    const id = await create(shown, image);
    const { html, about, noindex, title, opening } = await openHtml(`${id}/html`);
    expect(about).toEqual([200, "*", "text/html; charset=utf-8"]);
    expect(noindex).toBe(false);
    expect(title).toBe("名 - tsuduri");
    expect(opening).toEqual({
      playerName: "持ち主",
      secrecy: "",
      version: { savedAt: 1_800_000_000, name: "" },
      content: { ...contentOf(), ...changedForOthers },
      image,
      isAuthor: false,
      isPast: false,
    });
    expect(html).not.toMatch(/<(?:script|link|img)[^>]+(?:src|href)=/);
    for (const holder of ["Yuxi (Evan) You", "Vitaly Puzrin", "Felix Böhm", "Unicode, Inc."]) {
      expect(html).toContain(holder);
    }
    expect(html).toContain("Permission is hereby granted");
  });

  it.each([
    { secrecy: "battle", viewer: "持ち主", query: "", shows: true },
    { secrecy: "all", viewer: "ほかの人", query: "", shows: false },
    { secrecy: "all", viewer: "持ち主", query: "?check-view", shows: false },
  ] as const)("一覧に非表示の「$secrecy」のシートの「$query」を$viewer が保存する時は、閲覧画面と同じ欄と印を入れて、コメントアウトの文字は消す", async ({
    secrecy,
    viewer,
    query,
    shows,
  }) => {
    const id = await create({ secrecy, listing: "" }, image);
    const { opening, noindex } = await openHtml(`${id}/html${query}`, await cookieOf(viewer));
    expect(opening.content).toEqual(shows ? { ...contentOf(), ...changedForOthers } : newSheet());
    expect([opening.image, opening.isAuthor, noindex]).toEqual([shows ? image : "", shows, true]);
  });

  it("「?log=」の版を保存する", async () => {
    const id = await create();
    setTime(60);
    await saveSheet(ownerCookie, id, { content: contentOf("次の名"), visibility: shown });
    const { title, opening } = await openHtml(`${id}/html?log=2027-01-15-17-00-00`);
    expect([title, opening.isPast]).toEqual(["名 【2027-01-15 17:00】 - tsuduri", true]);
  });
});

describe("断る返事", () => {
  const restricted = "閲覧が制限されているデータです。";
  const paths = {
    数値を秘匿したシート: () => create({ secrecy: "battle", listing: "1" }),
    全て秘匿したシート: () => create({ secrecy: "all", listing: "1" }),
    ないシート: async () => "zzzzzz",
    削除したシート: async () => {
      const id = await create();
      await deleteSheet(ownerCookie, id);
      return id;
    },
  };

  it.each([
    { title: "数値を秘匿したシート", status: 403, message: restricted },
    { title: "全て秘匿したシート", status: 403, message: restricted },
    { title: "ないシート", status: 404, message: "シートが見つかりませんでした。" },
    { title: "削除したシート", status: 410, message: "削除されたシートです。" },
  ] as const)("$title の出力は、理由を入れた $status の JSON で断る", async ({ title, status, message }) => {
    const id = await paths[title]();
    for (const viewer of rest) {
      const cookie = await cookieOf(viewer);
      for (const output of ["json", "palette"]) {
        expect(await openJson(`kamigakari/${id}/${output}`, cookie)).toEqual({
          status,
          readableFrom: "*",
          json: { result: "error", message, data: null },
        });
      }
    }
  });

  it("ない画像も、同じ形で断る", async () => {
    expect(await openJson("images/none")).toEqual({
      status: 404,
      readableFrom: "*",
      json: { result: "error", message: "画像が見つかりませんでした。", data: null },
    });
  });

  it("処理の途中のエラーは、中身を出さずに記録に残して断る", async () => {
    const logged = vi.spyOn(console, "error").mockReturnValue();
    await env.DB.exec("drop table images");
    expect(await openJson("images/none")).toEqual({
      status: 500,
      readableFrom: "*",
      json: { result: "error", message: "サーバーでエラーが発生しました。", data: null },
    });
    expect(logged).toHaveBeenCalledOnce();
  });
});

it("画像は、どのサイトのページからも読める", async () => {
  const { json } = await openJson(`kamigakari/${await create(shown, image)}/json`);
  const response = await visit("GET", new URL(json.imageURL as string).pathname);
  expect(response.headers.get("access-control-allow-origin")).toBe("*");
  expect([...(await response.bytes())]).toEqual([1, 2, 3]);
});
