import { beforeEach, describe, expect, it } from "vitest";
import { changeLevel, newSheet } from "../../src/kamigakari/sheet";
import type { SheetContent } from "../../src/kamigakari/sheet";
import { totalsOf } from "../../src/kamigakari/totals";
import type {
  EditedSheet,
  SavedSheetOpening,
  ViewOpening,
  ViewRefusal,
} from "../../src/sheet/api";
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

const [open, dataHidden, allHidden] = ["", "battle", "all"] as const;
const [listed, unlisted] = ["1", ""] as const;
const shown: Visibility = { secrecy: open, listing: listed };

/** 見せる欄にも見せない欄にも値があるシート */
function filledSheet(name = "名"): SheetContent {
  const content = newSheet();
  Object.assign(content, { name, kana: "ふりがな", epithet: "二つ名", tags: "印" });
  Object.assign(content, { memo: "メモ", freeHistory: "履歴", transactions: "収支" });
  content.belongings = [{ name: "品", count: 2, kind: "消耗", price: 100, effect: "効果" }];
  Object.assign(content.profile, { 年齢: "17", 性別: "男", 種別: "獣型" });
  content.design.mainHue = 100;
  content.race.name = "|種族《しゅぞく》";
  content.mainTitle.name = "**主**";
  content.subTitle.name = "副";
  content.unit.displayName = "コマの名前";
  content.talentCandidates = [placeOf("候補")];
  changeLevel(content, 2);
  return content;
}

let ownerCookie: string;
beforeEach(async () => {
  setTime(0);
  ownerCookie = await logIn(owner);
});

/** 持ち主の新しいシートを保存して、ID を返す */
const create = (visibility = shown, content = filledSheet()) =>
  createSheet(ownerCookie, { content, visibility });

/** 基準から seconds 秒後にシートを保存し直す */
function save(id: string, seconds: number, name: string, visibility = shown) {
  setTime(seconds);
  const body: EditedSheet = { content: filledSheet(name), visibility };
  return saveSheet(ownerCookie, id, body);
}

const nameVersion = (id: string, log: string, name: unknown, cookie = ownerCookie) =>
  visit("PUT", `/api/kamigakari/${id}/versions${log}`, cookie, { name });

/** 閲覧画面の HTML から読み取ったもの */
async function openPage(path: string, cookie = "") {
  const response = await visit("GET", path, cookie);
  const html = await response.text();
  return {
    status: response.status,
    title: /<title>(.*?)<\/title>/s.exec(html)![1],
    previewTitle: /<meta property="og:title" content="(.*?)">/s.exec(html)?.[1],
    summary: /<meta property="og:description" content="(.*?)">/s.exec(html)?.[1],
    noindex: html.includes('<meta name="robots" content="noindex">'),
    opening: openingIn(html) as ViewOpening<SheetContent> & ViewRefusal,
  };
}

// 基準の日時から 60 秒ごとの版を指す「?log=」
const firstLog = "?log=2027-01-15-17-00-00";
const secondLog = "?log=2027-01-15-17-01-00";

describe("見る人に渡すもの", () => {
  const partOfSheet = (): SheetContent => {
    const { name, kana, epithet, tags, memo, freeHistory, design } = filledSheet();
    const empty = newSheet();
    const profile = { ...empty.profile, 年齢: "17", 性別: "男" };
    return { ...empty, name, kana, epithet, tags, memo, freeHistory, design, profile };
  };
  const title = "名 - tsuduri";
  const hiddenTitle = "非公開データ - tsuduri";
  const all = { content: filledSheet, title, summary: "種族:種族　性別:男　年齢:17　称号:主／副" };
  const allForOthers = { ...all, content: () => ({ ...filledSheet(), talentCandidates: [] }) };
  const part = { content: partOfSheet, title, summary: "性別:男　年齢:17" };
  const none = { content: newSheet, title: hiddenTitle, summary: undefined };

  it.each([
    { secrecy: open, to: authors, query: "", isAuthor: true, ...all },
    { secrecy: open, to: rest, query: "", isAuthor: false, ...allForOthers },
    { secrecy: dataHidden, to: authors, query: "", isAuthor: true, ...all },
    { secrecy: dataHidden, to: rest, query: "", isAuthor: false, ...part },
    { secrecy: dataHidden, to: authors, query: "?check-view", isAuthor: false, ...part },
    { secrecy: allHidden, to: authors, query: "", isAuthor: true, ...all },
    { secrecy: allHidden, to: rest, query: "", isAuthor: false, ...none },
    { secrecy: allHidden, to: authors, query: "?check-view", isAuthor: false, ...none },
  ])(
    "「$secrecy」のシートの「$query」を $to が開く",
    async ({ secrecy, to, query, isAuthor, content, title, summary }) => {
      const id = await create({ secrecy, listing: listed });
      for (const viewer of to) {
        expect(await openPage(`/kamigakari/${id}${query}`, await cookieOf(viewer))).toEqual({
          status: 200,
          title,
          previewTitle: title,
          summary,
          noindex: false,
          opening: {
            playerName: "持ち主",
            secrecy,
            ...(title !== hiddenTitle && { version: { savedAt: 1_800_000_000, name: "" } }),
            content: content(),
            image: "",
            isAuthor,
            isPast: false,
          },
        });
      }
    },
  );

  const written = {
    transactions: "//剣::-500*2 と盾::-30\n薬::+10",
    memo: "前\n//隠す\n```\n//残す\n```\n後",
    freeHistory: "- ```\n  例\n  ```\n//隠す\n//隠す",
  };
  const uncommented = {
    transactions: "//::-500*2::-30\n薬::+10",
    memo: "前\n\n```\n//残す\n```\n後",
    freeHistory: "- ```\n  例\n  ```\n\n",
  };
  it.each([
    { to: authors, query: "", texts: written },
    { to: authors, query: "?check-view", texts: uncommented },
    { to: rest, query: "", texts: uncommented },
  ])("コメントアウトの行のある「$query」を $to が開く", async ({ to, query, texts }) => {
    const id = await create(shown, { ...filledSheet(), ...written });
    for (const viewer of to) {
      const { opening } = await openPage(`/kamigakari/${id}${query}`, await cookieOf(viewer));
      expect(opening.content).toMatchObject(texts);
      expect(totalsOf(opening.content).gold.transactions).toBe(-1020);
    }
  });

  it("HTML のタグの形の文字も、書いたとおりに渡す", async () => {
    const name = "</script>\u2028</title><b>&amp;\"'\\";
    const page = await openPage(`/kamigakari/${await create(shown, filledSheet(name))}`);
    const { title, previewTitle, opening } = page;
    expect(opening.content.name).toBe(name);
    expect(previewTitle).toBe("</script>\u2028</title><b>&amp;amp;&quot;'\\ - tsuduri");
    expect(title).toBe("&lt;/script&gt;\u2028&lt;/title&gt;&lt;b&gt;&amp;amp;\"'\\ - tsuduri");
  });
});

describe("版ごとの題名と検索エンジンに載せない印", () => {
  it.each([
    { query: "", listing: listed, title: "二の名 - tsuduri", noindex: false },
    { query: "", listing: unlisted, title: "二の名 - tsuduri", noindex: true },
    { query: firstLog, listing: listed, title: "一の名 【版の名】 - tsuduri", noindex: false },
    { query: firstLog, listing: unlisted, title: "一の名 【版の名】 - tsuduri", noindex: true },
    { query: secondLog, listing: listed, title: "二の名 【2027-01-15 17:01】 - tsuduri", noindex: true },
  ])("「$listing」のシートの「$query」", async ({ query, listing, title, noindex }) => {
    const id = await create(shown, filledSheet("一の名"));
    await save(id, 60, "二の名", { secrecy: open, listing });
    await nameVersion(id, firstLog, "版の名");
    expect(await openPage(`/kamigakari/${id}${query}`)).toMatchObject({ title, noindex });
  });

  it.each([
    { name: "**名**|字《かな》", epithet: "二つ名", title: "名字 - tsuduri" },
    { name: "", epithet: "__二つ名__", title: "“二つ名” - tsuduri" },
  ])("名前「$name」と二つ名「$epithet」の題名は「$title」", async ({ title, ...names }) => {
    const id = await create(shown, { ...newSheet(), ...names });
    expect((await openPage(`/kamigakari/${id}`)).title).toBe(title);
  });

  it.each([
    { secrecy: dataHidden, to: [...authors, ...rest], title: "名 【版の名】 - tsuduri", name: "版の名" },
    { secrecy: allHidden, to: authors, title: "名 【版の名】 - tsuduri", name: "版の名" },
    { secrecy: allHidden, to: rest, title: "非公開データ - tsuduri", name: undefined },
  ])("「$secrecy」のシートの名前のある版を $to が開く", async ({ secrecy, to, title, name }) => {
    const id = await create({ secrecy, listing: listed });
    await nameVersion(id, firstLog, "版の名");
    for (const viewer of to) {
      const page = await openPage(`/kamigakari/${id}${firstLog}`, await cookieOf(viewer));
      expect(page).toMatchObject({ title, noindex: false });
      expect(page.opening.version?.name).toBe(name);
    }
  });
});

it("ユーザー名を変えると、シートを保存し直さずに閲覧画面と過去の版のプレイヤー名が変わる", async () => {
  const id = await create();
  await save(id, 60, "名");
  await visit("PUT", "/api/account/name", ownerCookie, { playerName: "次の人" });
  for (const log of ["", firstLog]) {
    expect((await openPage(`/kamigakari/${id}${log}`)).opening.playerName).toBe("次の人");
  }
});

describe("過去の版", () => {
  it("保存した時の中身と、シートの今の秘匿の範囲で開く", async () => {
    const id = await create(shown, filledSheet("一の名"));
    await save(id, 60, "二の名", { secrecy: dataHidden, listing: listed });
    const { opening } = await openPage(`/kamigakari/${id}${firstLog}`);
    expect(opening.version).toEqual({ savedAt: 1_800_000_000, name: "" });
    expect(opening.content).toMatchObject({ name: "一の名", belongings: [] });
  });

  it("入力画面は、その版の中身と今の閲覧可否設定で開く", async () => {
    const id = await create(shown, filledSheet("一の名"));
    const visibility: Visibility = { secrecy: allHidden, listing: unlisted };
    await save(id, 60, "二の名", visibility);
    const response = await visit("GET", `/api/kamigakari/${id}${firstLog}`, ownerCookie);
    expect(await response.json<SavedSheetOpening>()).toEqual({
      playerName: "持ち主",
      visibility,
      content: filledSheet("一の名"),
      image: "",
    });
  });
});

describe("版の一覧", () => {
  it.each([
    { secrecy: open, to: [...authors, ...rest], status: 200 },
    { secrecy: dataHidden, to: authors, status: 200 },
    { secrecy: dataHidden, to: rest, status: 403 },
    { secrecy: allHidden, to: authors, status: 200 },
    { secrecy: allHidden, to: rest, status: 403 },
  ])("「$secrecy」のシートを $to が開くと $status", async ({ secrecy, to, status }) => {
    const id = await create();
    await save(id, 60, "名", { secrecy, listing: listed });
    await nameVersion(id, secondLog, "版の名");
    for (const viewer of to) {
      const path = `/api/kamigakari/${id}/versions`;
      const response = await visit("GET", path, await cookieOf(viewer));
      expect(response.status).toBe(status);
      if (status !== 200) continue;
      expect(await response.json()).toEqual([
        { savedAt: 1_800_000_000, name: "" },
        { savedAt: 1_800_000_060, name: "版の名" },
      ]);
    }
  });
});

describe("版の命名", () => {
  const nameOf = async (id: string) => (await openPage(`/kamigakari/${id}`)).opening.version?.name;

  it.each([
    { viewer: "持ち主", status: 204 },
    { viewer: "管理者", status: 204 },
    { viewer: "ほかの人", status: 403 },
    { viewer: "ログインしていない人", status: 401 },
  ] as const)("$viewer が名前を付け直すと $status", async ({ viewer, status }) => {
    const id = await create();
    await nameVersion(id, firstLog, "前の名");
    const response = await nameVersion(id, firstLog, "次の名", await cookieOf(viewer));
    expect(response.status).toBe(status);
    expect(await nameOf(id)).toBe(status === 204 ? "次の名" : "前の名");
  });

  it.each([
    { name: "", status: 204 },
    { name: "字".repeat(100), status: 204 },
    { name: "🎲".repeat(100), status: 204 },
    { name: "字".repeat(101), status: 400 },
    { name: 1, status: 400 },
  ])("名前「$name」は $status", async ({ name, status }) => {
    const id = await create();
    await nameVersion(id, firstLog, "前の名");
    expect((await nameVersion(id, firstLog, name)).status).toBe(status);
    expect(await nameOf(id)).toBe(status === 204 ? name : "前の名");
  });
});

describe("開けないもの", () => {
  const noVersion = "過去ログが見つかりませんでした。";
  const paths = {
    ないシート: async () => "kamigakari/zzzzzz",
    ないゲーム: async () => `none/${await create()}`,
    ない版: async () => `kamigakari/${await create()}${secondLog}`,
    日時でない版: async () => `kamigakari/${await create()}?log=2027-13-01-00-00-00`,
    形の違う版: async () => `kamigakari/${await create()}?log=1800000000`,
    削除したシート: async () => {
      const id = await create();
      await deleteSheet(ownerCookie, id);
      return `kamigakari/${id}`;
    },
  };

  it.each([
    { title: "ないゲーム", status: 404, reason: "ゲームが見つかりませんでした。" },
    { title: "ないシート", status: 404, reason: "シートが見つかりませんでした。" },
    { title: "ない版", status: 404, reason: noVersion },
    { title: "日時でない版", status: 404, reason: noVersion },
    { title: "形の違う版", status: 404, reason: noVersion },
    { title: "削除したシート", status: 410, reason: "削除されたシートです。" },
  ] as const)("$title には「$reason」と返す", async ({ title, status, reason }) => {
    const path = await paths[title]();
    const page = await openPage(`/${path}`);
    expect(page).toEqual({
      status,
      title: "tsuduri",
      previewTitle: "tsuduri",
      summary: undefined,
      noindex: true,
      opening: { reason },
    });
    const response = await visit("GET", `/api/${path}`, ownerCookie);
    expect({ status: response.status, reason: await response.text() }).toEqual({ status, reason });
  });

  it.each(["ない版", "形の違う版"] as const)("%sには名前を付けられない", async (title) => {
    const [path, log] = (await paths[title]()).split("?");
    const response = await visit("PUT", `/api/${path}/versions?${log}`, ownerCookie, { name: "名" });
    expect({ status: response.status, reason: await response.text() }).toEqual({
      status: 404,
      reason: noVersion,
    });
  });
});
