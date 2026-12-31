import { describe, expect, it } from "vitest";
import { changeLevel, emptyTalent, newSheet, readSheet } from "../../src/kamigakari/sheet";
import type { SheetContent, TalentPlace } from "../../src/kamigakari/sheet";
import { changeTiming, isMisplaced, moveTalents, setAside, sourcesOf } from "../../src/kamigakari/talents";
import { placeOf } from "./talent-places";

/** 世界干渉LV が level の新しいシートを作る */
function sheetAt(level: number) {
  const sheet = newSheet();
  changeLevel(sheet, level);
  return sheet;
}

const framesText = ({ talentFrames }: SheetContent) =>
  talentFrames.map(({ kind, level }) => `${level}${kind}`).join(" ");

const creationFrames = "1種族 1種族 1自動 1自動 1選択 1選択";
const framesToTwenty =
  "2選択 3選択 4選択 5選択 5種族 6選択 7選択 8選択 9選択 10選択 10種族 10自動 " +
  "11選択 12選択 13選択 14選択 15選択 15種族 16選択 17選択 18選択 19選択 20選択 20種族 20自動";

describe("タレントの枠", () => {
  it.each([
    { level: 1, frames: creationFrames },
    { level: 5, frames: `${creationFrames} 2選択 3選択 4選択 5選択 5種族` },
    { level: 20, frames: `${creationFrames} ${framesToTwenty}` },
  ])("世界干渉LV $level までに増える", ({ level, frames }) => {
    expect(framesText(sheetAt(level))).toBe(frames);
  });

  it("世界干渉LV を下げると下がった分だけなくなる", () => {
    const sheet = sheetAt(10);
    changeLevel(sheet, 4);
    expect(framesText(sheet)).toBe(`${creationFrames} 2選択 3選択 4選択`);
  });
});

describe("タレントの並べ替え", () => {
  const placeNamed = (name: string) => placeOf(name === "空" ? "" : name);
  const namesOf = (places: readonly TalentPlace[]) =>
    places.map(({ talents }) => talents[0]!.name || "空").join("");

  /**
   * 「枠|候補」の形の 1 文字ずつの名前で、タレントを置いたシートを作る。
   * 枠は世界干渉LV 2 の、種族 2 つと自動 2 つと選択 3 つ
   */
  function sheetWith(text: string) {
    const sheet = sheetAt(2);
    const [frames, candidates] = text.split("|") as [string, string];
    for (const [index, name] of [...frames].entries()) {
      Object.assign(sheet.talentFrames[index]!, placeNamed(name));
    }
    sheet.talentCandidates = [...candidates].map(placeNamed);
    return sheet;
  }
  const textOf = ({ talentFrames, talentCandidates }: SheetContent) =>
    `${namesOf(talentFrames)}|${namesOf(talentCandidates)}`;

  /** 枠の後ろに候補を続けて数えた番号で動かす */
  function move(sheet: SheetContent, from: number, to: number) {
    const places = [...sheet.talentFrames, ...sheet.talentCandidates];
    moveTalents(sheet, places[from]!, places[to]!);
  }

  it.each([
    { title: "同じ種類の枠へは割り込む", from: 6, to: 4, before: "一二三四五六七|甲", after: "一二三四七五六|甲" },
    { title: "同じ種類の下の枠へも割り込む", from: 4, to: 6, before: "一二三四五六七|甲", after: "一二三四六七五|甲" },
    { title: "違う種類の枠とは入れ替わる", from: 1, to: 5, before: "一二三四五六七|甲", after: "一六三四五二七|甲" },
    { title: "同じ種類の空の枠へはほかを動かさずに置く", from: 6, to: 4, before: "一二三四空六七|甲", after: "一二三四七六空|甲" },
    { title: "違う種類の空の枠へも置ける", from: 0, to: 5, before: "一二三四五空七|甲", after: "空二三四五一七|甲" },
  ])("枠から枠への $title", ({ from, to, before, after }) => {
    const sheet = sheetWith(before);
    move(sheet, from, to);
    expect(textOf(sheet)).toBe(after);
  });

  it.each([
    { title: "その枠のタレントと入れ替わる", from: 7, to: 5, before: "一二三四五六七|甲", after: "一二三四五甲七|六" },
    { title: "下に空の枠があっても入れ替わる", from: 7, to: 4, before: "一二三四五六空|甲乙", after: "一二三四甲六空|五乙" },
    { title: "上に空の枠があっても入れ替わる", from: 8, to: 6, before: "一二三四空六七|甲乙", after: "一二三四空六乙|甲七" },
    { title: "空の枠へはそのまま置く", from: 7, to: 0, before: "空二三四五六七|甲乙", after: "甲二三四五六七|乙" },
    { title: "空の候補から空の枠へは何も変わらない", from: 7, to: 0, before: "空二三四五六七|空乙", after: "空二三四五六七|空乙" },
    { title: "動かしていない空の候補は残る", from: 7, to: 6, before: "一二三四五六空|甲空", after: "一二三四五六甲|空" },
  ])("候補から枠へ動かすと $title", ({ from, to, before, after }) => {
    const sheet = sheetWith(before);
    move(sheet, from, to);
    expect(textOf(sheet)).toBe(after);
  });

  it.each([
    { title: "候補とは入れ替わる", from: 2, to: 7, before: "一二三四五六七|甲乙", after: "一二甲四五六七|三乙" },
    { title: "空の候補へはそのまま置く", from: 2, to: 7, before: "一二三四五六七|空乙", after: "一二空四五六七|三乙" },
    { title: "空の枠から空の候補へは何も変わらない", from: 0, to: 7, before: "空二三四五六七|空乙", after: "空二三四五六七|空乙" },
    { title: "空の枠から候補へはその候補が枠に入る", from: 0, to: 8, before: "空二三四五六七|甲乙", after: "乙二三四五六七|甲" },
  ])("枠から候補への $title", ({ from, to, before, after }) => {
    const sheet = sheetWith(before);
    move(sheet, from, to);
    expect(textOf(sheet)).toBe(after);
  });

  it.each([
    { from: 7, to: 9, after: "乙丙甲" },
    { from: 9, to: 7, after: "丙甲乙" },
  ])("$from 番目の候補を $to 番目へ動かすと割り込んで $after", ({ from, to, after }) => {
    const sheet = sheetWith("一二三四五六七|甲乙丙");
    move(sheet, from, to);
    expect(textOf(sheet)).toBe(`一二三四五六七|${after}`);
  });

  it.each([
    { title: "最後の候補になって枠は空になる", from: 2, before: "一二三四五六七|甲", after: "一二空四五六七|甲三" },
    { title: "候補がなくても候補になる", from: 2, before: "一二三四五六七|", after: "一二空四五六七|三" },
    { title: "空の枠からは何も増えない", from: 0, before: "空二三四五六七|甲", after: "空二三四五六七|甲" },
  ])("枠のタレントを候補に出すと $title", ({ from, before, after }) => {
    const sheet = sheetWith(before);
    setAside(sheet.talentCandidates, sheet.talentFrames[from]!);
    expect(textOf(sheet)).toBe(after);
  });

  it("「増」で足した行も一緒に、枠へも候補へも動く", () => {
    const sheet = sheetWith("一二三四五六七|");
    const { talentFrames, talentCandidates } = sheet;
    talentFrames[4]!.talents.push({ ...emptyTalent(), name: "子" });
    const states: string[][] = [];
    const record = (place: TalentPlace | undefined) =>
      states.push(place!.talents.map(({ name }) => name));
    move(sheet, 4, 5);
    record(talentFrames[5]);
    setAside(talentCandidates, talentFrames[5]!);
    record(talentCandidates[0]);
    expect(states).toEqual([
      ["五", "子"],
      ["五", "子"],
    ]);
  });
});

describe("タレントの候補", () => {
  it("候補の欄がない中身は、候補が 0 行のシートとして読む", () => {
    const { talentCandidates, ...old } = newSheet();
    expect([talentCandidates, readSheet(old)]).toEqual([[], newSheet()]);
  });
});

describe("タイミングの書き換え", () => {
  it.each([
    { timing: "常時", before: ["", ""], after: ["使用者", "使用者"] },
    { timing: "常時", before: ["3マス", ""], after: ["3マス", "使用者"] },
    { timing: "常時", before: ["", "1体"], after: ["使用者", "1体"] },
    { timing: "常時", before: ["3マス", "1体"], after: ["3マス", "1体"] },
    { timing: "攻撃", before: ["", ""], after: ["", ""] },
  ])("距離と対象が $before のタレントを「$timing」にすると $after", ({ timing, before, after }) => {
    const [range, target] = before as [string, string];
    const talent = { ...emptyTalent(), range, target };
    changeTiming(talent, timing);
    expect([talent.timing, talent.range, talent.target]).toEqual([timing, ...after]);
  });
});

describe("タレントの取得元", () => {
  const frameOf = (sheet: SheetContent, level: number, kind: string) =>
    sheet.talentFrames.find((frame) => frame.level === level && frame.kind === kind)!;

  it.each([
    { level: 1, kind: "自動", sources: "種族 共通種族 甲A 乙 共通" },
    { level: 4, kind: "選択", sources: "種族 共通種族 甲A 乙 共通" },
    { level: 5, kind: "選択", sources: "種族 共通種族 甲A 乙 丙B 共通 高位" },
    { level: 5, kind: "種族", sources: "種族 共通種族 甲A 乙 丙B 共通" },
    { level: 6, kind: "選択", sources: "種族 共通種族 甲A 乙 丙B 共通" },
    { level: 10, kind: "自動", sources: "種族 共通種族 甲A 乙 丙B 共通 高位" },
  ])("世界干渉LV $level の「$kind」の枠の候補は $sources", ({ level, kind, sources }) => {
    const sheet = sheetAt(10);
    Object.assign(sheet.mainTitle, { name: "甲", type: "A" });
    Object.assign(sheet.subTitle, { name: "乙", type: "" });
    sheet.acquiredTitles = [{ name: "丙", type: "B", level: "5" }];
    expect(sourcesOf(sheet, frameOf(sheet, level, kind)).join(" ")).toBe(sources);
  });

  it("枠に置かないタレントの候補は、取得した世界干渉LV によらない全部の称号と「高位」", () => {
    const sheet = sheetAt(1);
    Object.assign(sheet.mainTitle, { name: "甲", type: "A" });
    sheet.acquiredTitles = ["20", "", "作成時"].map((level) => ({ name: `丙${level}`, type: "B", level }));
    expect(sourcesOf(sheet, undefined).join(" ")).toBe("種族 共通種族 甲A 丙20B 丙B 丙作成時B 共通 高位");
  });

  it.each(["", "0", "作成時"])(
    "取得した世界干渉LV が「%s」の称号は、どの枠の候補にも出さない",
    (acquired) => {
      const sheet = sheetAt(20);
      sheet.acquiredTitles = [{ name: "丙", type: "B", level: acquired }];
      const sources = sheet.talentFrames.flatMap((frame) => sourcesOf(sheet, frame));
      expect(sources).not.toContain("丙B");
    },
  );

  it.each([
    { level: 1, kind: "自動", source: "高位", misplaced: true },
    { level: 4, kind: "選択", source: "高位", misplaced: true },
    { level: 5, kind: "選択", source: "高位", misplaced: false },
    { level: 5, kind: "種族", source: "高位", misplaced: true },
    { level: 10, kind: "選択", source: "高位", misplaced: false },
    { level: 10, kind: "自動", source: "高位", misplaced: false },
    { level: 4, kind: "選択", source: "共通", misplaced: false },
  ])("世界干渉LV $level の「$kind」の枠の「$source」のタレントが誤りかは $misplaced", ({ level, kind, source, misplaced }) => {
    const frame = frameOf(sheetAt(10), level, kind);
    expect(isMisplaced(frame, { ...emptyTalent(), source })).toBe(misplaced);
  });
});
