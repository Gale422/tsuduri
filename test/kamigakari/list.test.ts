import { describe, expect, it } from "vitest";
import { listValuesOf } from "../../src/kamigakari/list";
import { emptyAcquiredTitle, emptySession, newSheet } from "../../src/kamigakari/sheet";
import type { Session, SheetContent } from "../../src/kamigakari/sheet";
import { genders } from "../../src/kamigakari/terms";

/** 新しいシートを edit で書き換えた時の行の値 */
function valuesOf(edit: (sheet: SheetContent) => void) {
  const sheet = newSheet();
  edit(sheet);
  return listValuesOf(sheet);
}

const letters = (count: number) => "字".repeat(count);
const session = (values: Partial<Session>) => ({ ...emptySession(), ...values });

it("新しいシートの行の値", () => {
  expect(listValuesOf(newSheet())).toEqual({
    name: "",
    epithet: "",
    tags: [],
    年齢: "",
    性別: "？",
    race: "",
    level: 1,
    exp: 0,
    titles: [],
    session: "",
  });
});

it("書式の記号とルビの読みを除く", () => {
  const values = valuesOf((sheet) => {
    Object.assign(sheet, { name: "|封神《ほうしん》", epithet: "**二つ名**" });
    Object.assign(sheet.profile, { 年齢: "**17**", 性別: "__女__" });
    sheet.race.name = "{{種族}}";
    sheet.mainTitle.name = "~~称号~~";
    sheet.sessions = [session({ title: "[第一話](https://example.com/)", gm: "語り手" })];
  });
  expect(values).toMatchObject({
    name: "封神",
    epithet: "二つ名",
    年齢: "17歳",
    性別: "♀",
    race: "種族",
    titles: ["称号"],
    session: "第一話",
  });
});

describe("長い文字", () => {
  const cases: { title: string; limit: number; read: (text: string) => unknown }[] = [
    {
      title: "種族",
      limit: 30,
      read: (text) => valuesOf((sheet) => (sheet.race.name = text)).race,
    },
    {
      title: "年齢",
      limit: 20,
      read: (text) => valuesOf((sheet) => (sheet.profile.年齢 = text)).年齢,
    },
    {
      title: "称号",
      limit: 20,
      read: (text) => valuesOf((sheet) => (sheet.subTitle.name = text)).titles[0],
    },
    {
      title: "セッション名",
      limit: 108,
      read: (text) =>
        valuesOf((sheet) => (sheet.sessions = [session({ title: text, gm: "語り手" })])).session,
    },
  ];

  it.each(cases)("$title は $limit 文字で切る", ({ limit, read }) => {
    expect(read(letters(limit))).toBe(letters(limit));
    expect(read(letters(limit + 1))).toBe(`${letters(limit)}...`);
  });
});

it("性別の欄の候補は、「？」のほかに 3 つの記号に分かれる", () => {
  const symbols = genders.map((gender) => valuesOf((sheet) => (sheet.profile.性別 = gender)).性別);
  expect(symbols).toEqual(["♂", "♀", "？", "―", "？", "？"]);
});

it("称号は、メイン称号とサブ称号と高位タレントで取得した称号の順に、書いたものだけ並べる", () => {
  const values = valuesOf((sheet) => {
    const names = ["高位1", "", "　", "{{ }}", "高位2"];
    sheet.acquiredTitles = names.map((name) => ({ ...emptyAcquiredTitle(), name }));
    sheet.mainTitle.name = "メイン";
    sheet.subTitle.name = "サブ";
  });
  expect(values.titles).toEqual(["メイン", "サブ", "高位1", "高位2"]);
});

it("世界干渉LV と、セッション履歴の経験値の取得総計を出す", () => {
  const values = valuesOf((sheet) => {
    sheet.growths = [[], [], []];
    Object.assign(sheet.regulation, { method: "exp", exp: 500 });
    sheet.sessions = [session({ exp: "100+20" }), session({ exp: "30" })];
  });
  expect(values).toMatchObject({ level: 4, exp: 650 });
});

it("最後に参加したセッションは、タイトルと GM の両方がある最後の行", () => {
  const values = valuesOf((sheet) => {
    sheet.sessions = [
      session({ title: "第一話", gm: "語り手" }),
      session({ title: "第二話", gm: "語り手" }),
      session({ title: "第三話" }),
      session({ gm: "語り手" }),
    ];
  });
  expect(values.session).toBe("第二話");
});
