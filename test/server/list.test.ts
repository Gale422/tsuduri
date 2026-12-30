import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import type { ListValues } from "../../src/kamigakari/list";
import { changeLevel, newSheet } from "../../src/kamigakari/sheet";
import type { EditedSheet } from "../../src/sheet/api";
import type { ListOpening } from "../../src/sheet/list";
import type { Visibility } from "../../src/sheet/visibility";
import {
  authors,
  cookieOf,
  createSheet,
  logIn,
  other,
  owner,
  rest,
  saveSheet,
  setTime,
  visit,
} from "./site";
import type { Viewer } from "./site";

const [listed, unlisted] = ["1", ""] as const;
const shown: Visibility = { secrecy: "", listing: listed };

/** どの列にも値があるシート */
function filledSheet(visibility: Visibility, name = "名"): EditedSheet {
  const content = newSheet();
  Object.assign(content, { name, epithet: "二つ名", tags: "印 友" });
  Object.assign(content.profile, { 年齢: "17", 性別: "男" });
  content.race.name = "種族";
  content.mainTitle.name = "称号";
  changeLevel(content, 3);
  Object.assign(content.sessions[0]!, { title: "第一話", gm: "語り手", exp: "100" });
  return { content, visibility };
}

const openValues = { name: "名", epithet: "二つ名", tags: ["印", "友"], 年齢: "17歳", 性別: "♂" };
const allValues = {
  ...openValues,
  race: "種族",
  level: 3,
  exp: 100,
  titles: ["称号"],
  session: "第一話",
};

let ownerCookie: string;
beforeEach(async () => {
  setTime(0);
  ownerCookie = await logIn(owner);
});

/** 持ち主の新しいシートを保存して、ID を返す */
const create = (visibility: Visibility, name?: string) =>
  createSheet(ownerCookie, filledSheet(visibility, name));

const save = (id: string, visibility: Visibility, name?: string) =>
  saveSheet(ownerCookie, id, filledSheet(visibility, name));

/** viewer が query の一覧画面を開いた時に受け取る行 */
async function rowsFor(viewer: Viewer, query = ""): Promise<ListOpening<ListValues>> {
  return (await visit("GET", `/api/kamigakari/list${query}`, await cookieOf(viewer))).json();
}

describe("見る人と秘匿の範囲と一覧への表示と検索の組み合わせ", () => {
  const queries = ["", "?mylist=1", "?tag=友", "?tag=ない", "?mylist=1&tag=ない"];
  const valuesFor = { "": allValues, battle: openValues, all: {} };

  it.each(Object.keys(valuesFor) as (keyof typeof valuesFor)[])(
    "秘匿の範囲が「%s」のシート",
    async (secrecy) => {
      const ids = {
        [listed]: await create({ secrecy, listing: listed }),
        [unlisted]: await create({ secrecy, listing: unlisted }),
      };
      for (const viewer of [...authors, ...rest]) {
        const isAuthor = authors.includes(viewer);
        const values = isAuthor ? allValues : valuesFor[secrecy];
        const savedAt = isAuthor || secrecy !== "all" ? 1_800_000_000 : null;
        for (const query of queries) {
          const mylist = query.includes("mylist");
          const tagged = query === "?tag=友" && "tags" in values;
          const seesUnlisted = viewer === "管理者" || mylist || tagged;
          const expected = [
            { id: ids[listed], unlisted: false },
            ...(seesUnlisted ? [{ id: ids[unlisted], unlisted: true }] : []),
          ].map((row) => ({ player: "持ち主", ...row, savedAt, values }));
          const rows = await rowsFor(viewer, query);
          const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : 1);
          expect({ viewer, query, rows: rows.sort(byId) }).toEqual({
            viewer,
            query,
            rows: mylist && viewer !== "持ち主" ? [] : expected.sort(byId),
          });
        }
      }
    },
  );
});

it("行ごとに、そのシートの持ち主のユーザー名を付ける", async () => {
  const ids = {
    [await create(shown)]: "持ち主",
    [await create(shown)]: "持ち主",
    [await createSheet(await logIn(other), filledSheet(shown))]: "ほかの名",
  };
  const rows = await rowsFor("ログインしていない人");
  expect(Object.fromEntries(rows.map(({ id, player }) => [id, player]))).toEqual(ids);
});

it("検索するタグは、保存するタグと同じようにそろえる", async () => {
  const sheet = filledSheet({ secrecy: "", listing: unlisted });
  sheet.content.tags = "A1";
  const id = await createSheet(ownerCookie, sheet);
  const rows = await rowsFor("ほかの人", `?tag=${encodeURIComponent("　Ａ１ ")}`);
  expect(rows.map((row) => row.id)).toEqual([id]);
});

it("ユーザー名を変えると、シートを保存し直さずに一覧とマイリストの名前が変わる", async () => {
  await create(shown);
  await visit("PUT", "/api/account/name", ownerCookie, { playerName: '次の"名"' });
  for (const query of ["", "?mylist=1"]) {
    expect((await rowsFor("持ち主", query)).map(({ player }) => player)).toEqual(['次の"名"']);
  }
});

describe("保存し直した後の行", () => {
  it.each([
    { title: "一覧に非表示にした", before: shown, after: { secrecy: "", listing: unlisted } },
    { title: "一覧に表示した", before: { secrecy: "", listing: unlisted }, after: shown },
    {
      title: "一覧に表示したまま、値を伏せた",
      before: { secrecy: "battle", listing: listed },
      after: { secrecy: "all", listing: listed },
    },
  ] as const)("$title シートには、前の値が残らない", async ({ before, after }) => {
    const id = await create(before, "前の名");
    setTime(60);
    await save(id, after);
    const saved = await env.DB.prepare("select * from sheets").all();
    expect(saved.results).toMatchObject([{ id, ...after, saved_at: 1_800_000_060 }]);
    expect(JSON.stringify(saved.results)).not.toContain("前の名");
  });

  it("更新日時は、最新の版を保存した日時", async () => {
    const id = await create(shown);
    const savedAt = async () => (await rowsFor("ログインしていない人")).map((row) => row.savedAt);
    setTime(3);
    await save(id, shown);
    expect(await savedAt()).toEqual([1_800_000_000]);
    setTime(4);
    await save(id, shown);
    expect(await savedAt()).toEqual([1_800_000_004]);
  });

  it("記号や文字として正しくない文字も、書いたとおりに戻る", async () => {
    const name = "\"'\\a<>&\u001f\u2028\ud800🎲";
    await create({ secrecy: "", listing: unlisted }, name);
    const [row] = await rowsFor("持ち主", "?mylist=1");
    expect(JSON.stringify(row!.values.name)).toBe(JSON.stringify(name));
  });
});

it("ないゲームの一覧は断る", async () => {
  expect((await visit("GET", "/api/none/list")).status).toBe(404);
});
