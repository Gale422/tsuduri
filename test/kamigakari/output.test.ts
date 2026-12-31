import { describe, expect, it } from "vitest";
import { entriesOf } from "../../src/common/entries";
import { readEntries } from "../../src/common/reader";
import { sheetOutput } from "../../src/kamigakari/output";
import {
  changeLevel,
  emptyAcquiredTitle,
  emptyBelonging,
  emptyHandItem,
  emptyItemEffect,
  emptyPlace,
  emptyTalent,
  newSheet,
  readSheet,
} from "../../src/kamigakari/sheet";
import type { SheetContent } from "../../src/kamigakari/sheet";
import { sheetJsonOf } from "../../src/sheet/output";

/** シートの出力の JSON を、ファイルに書いて読み直した形で返す */
const jsonOf = (content: SheetContent): Record<string, unknown> =>
  JSON.parse(
    JSON.stringify(
      sheetJsonOf(sheetOutput, {
        game: "kamigakari",
        playerName: "遊ぶ人",
        visibility: { secrecy: "", listing: "1" },
        content,
      }),
    ),
  );

/** 新しいシートを change で書き換えた出力の JSON */
function jsonWith(change: (sheet: SheetContent) => void) {
  const sheet = newSheet();
  change(sheet);
  return jsonOf(sheet);
}

describe("シートの中身の項目", () => {
  /** 0 以上 1 未満の、毎回同じ順に並ぶでたらめな数 */
  let seed = 1;
  const random = () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647;
  const pick = <T>(choices: readonly T[]) => choices[Math.floor(random() * choices.length)]!;

  const values = [
    ...["", "字", "一行目\n二行目", "\n", "<b>太字</b>", '"引用"', "&lt;", "&amp;lt;br&amp;gt;", "a,b", "0", " "],
    ...["体力", "精神", "戦士", "A", "◎", "無印", "命中", "体力判定", "盾", "魔法武器", "両片手", "霊紋", "begin"],
    ...[0, 7, -3, 0.5, 1e21, -1e-7],
  ];

  /** 形の同じでたらめな値。文字と数の所にはどちらも入り、配列は 0 個から 3 個になる */
  function shaken(value: unknown): unknown {
    if (typeof value === "boolean") return random() < 0.5;
    if (Array.isArray(value)) {
      return Array.from({ length: Math.floor(random() * 4) }, () => shaken(pick(value)));
    }
    if (typeof value === "object" && value) {
      return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, shaken(item)]));
    }
    return pick(values);
  }

  /** どの配列にも 1 つ以上の値がある中身 */
  function fullSheet(): SheetContent {
    const sheet = newSheet();
    changeLevel(sheet, 3);
    sheet.growths = [["体力"], ["敏捷", "知性"]];
    sheet.acquiredTitles = [emptyAcquiredTitle()];
    sheet.belongings = [emptyBelonging()];
    sheet.unit.hiddenStatuses = ["霊紋", "感情"];
    for (const { talents } of sheet.talentFrames) {
      talents[0] = { ...emptyTalent(), changedCosts: ["偶"], alternativeCosts: ["奇"], paidCounts: [1] };
    }
    sheet.talentCandidates = [emptyPlace()];
    for (const item of [...sheet.handItems, ...sheet.armors]) item.effects = [emptyItemEffect()];
    return sheet;
  }

  it("でたらめなシートが、出力の JSON から元の中身に戻る", () => {
    const full = fullSheet();
    for (let count = 0; count < 300; count++) {
      const sheet = readSheet(shaken(full));
      expect(readEntries(readSheet, jsonOf(sheet))).toEqual(sheet);
    }
  });

  it("初めの値がある欄を空にしたシートも、空のまま戻る", () => {
    const sheet = newSheet();
    Object.assign(sheet, { spiritLimit: "", handItems: [], accessories: [], sessions: [] });
    Object.assign(sheet.regulation, { exp: "", gold: "" });
    sheet.lifeMultiplier.value = "";
    sheet.profile.種別 = "";
    sheet.gold.auto = false;
    expect(readEntries(readSheet, jsonOf(sheet))).toEqual(sheet);
  });

  it("ほかの項目と名前が重ならない", () => {
    const sheet = fullSheet();
    Object.assign(sheet.handItems[0]!, { name: "剣", check: 1 });
    const names = [
      ...["site", "game", "result", "playerName", "forbidden", "hide"],
      ...["unitStatus", "sheetURL", "imageURL"],
      ...readSheet.toEntries(sheet, "").map(([name]) => name),
      ...entriesOf("", sheetOutput.calculate(sheet).values).map(([name]) => name),
    ];
    expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
  });

  it("ゆとシートにもある項目は、ゆとシートと同じ名前にする", () => {
    const json = jsonWith((sheet) => {
      Object.assign(sheet, { name: "名", kana: "な", epithet: "夜", tags: "印", memo: "一\n二" });
      Object.assign(sheet, { transactions: "薬::-10", freeHistory: "昔" });
      sheet.race.name = "人";
      Object.assign(sheet.profile, { 年齢: "17", 性別: "男" });
      sheet.regulation = { method: "exp", level: 1, exp: 1, gold: 2, memo: "作成" };
      const session = { date: "日", title: "話", exp: "10", gold: "20", gm: "主", members: "仲間", memo: "記" };
      sheet.sessions = [session];
      sheet.connections = [{ name: "友", relation: "縁", memo: "記" }];
      Object.assign(sheet.unit, { displayName: "駒", color: "#112233", hiddenStatuses: ["霊紋", "感情"] });
      Object.assign(sheet.unit, { palettePlace: "begin", palette: "2D6", statuses: [{ label: "HP", value: "1/2" }] });
      Object.assign(sheet.unit, { outputsAllVariables: true, usesVariables: true, plainText: true });
      sheet.design = { mainHue: 1, mainSaturation: 2, mainLightness: 3, subHue: 4, subSaturation: 5 };
    });
    expect(json).toMatchObject({
      characterName: "名",
      characterNameRuby: "な",
      aka: "夜",
      tags: "印",
      race: "人",
      age: "17",
      gender: "男",
      freeNote: "一&lt;br&gt;二",
      freeHistory: "昔",
      cashbook: "薬::-10",
      history0Exp: "1",
      history0Money: "2",
      history0Note: "作成",
      historyNum: "1",
      history1Date: "日",
      history1Title: "話",
      history1Exp: "10",
      history1Money: "20",
      history1Gm: "主",
      history1Member: "仲間",
      history1Note: "記",
      connectionNum: "1",
      connection1Name: "友",
      connection1Relation: "縁",
      connection1Note: "記",
      moneyAuto: "1",
      namePlate: "駒",
      nameColor: "#112233",
      unitStatusNotOutput: "霊紋,感情",
      unitStatusNum: "1",
      unitStatus1Label: "HP",
      unitStatus1Value: "1/2",
      paletteInsertType: "begin",
      chatPalette: "2D6",
      chatPalettePropertiesAll: "1",
      paletteUseVar: "1",
      paletteRemoveTags: "1",
      colorHeadBgH: "1",
      colorHeadBgS: "2",
      colorHeadBgL: "3",
      colorBaseBgH: "4",
      colorBaseBgS: "5",
      expTotal: "11",
      expUsed: "0",
      expRest: "11",
      historyExpTotal: "11",
      historyMoneyTotal: "22",
      moneyTotal: "12",
    });
  });

  it("追加効果の項目は、装備品の種類と番号と追加効果の番号の後に、欄の名前を続ける", () => {
    const json = jsonWith((sheet) => {
      const effect = { ...emptyItemEffect(), name: "守", description: "固い", price: 300 };
      sheet.armors[0]!.effects = [
        { ...effect, limit: "1戦闘中1回", bonuses: [{ target: "装甲", value: 2 }] },
        { ...effect, limit: "―" },
      ];
    });
    expect(json).toMatchObject({
      armors1Effects1Name: "守",
      armors1Effects1Description: "固い",
      armors1Effects1Limit: "1戦闘中1回",
      armors1Effects1Price: "300",
      armors1Effects1Bonuses1Target: "装甲",
      armors1Effects1Bonuses1Value: "2",
      armors1Effects2Limit: "―",
    });
  });

  it("所持金を手で書いたシートは、書いた文字と計算の値の両方を持つ", () => {
    const json = jsonWith((sheet) => (sheet.gold = { auto: false, amount: "約 100" }));
    expect(json).toMatchObject({ money: "約 100", moneyTotal: "5000" });
    expect(json).not.toHaveProperty("moneyAuto");
  });
});

describe("計算の値の項目", () => {
  it("能力値と戦闘値と移動の値を、足す欄と同じ名前で書いて、0 も書く", () => {
    const json = jsonWith((sheet) => {
      sheet.race.abilities.体力 = 3;
      sheet.creationBonus = "体力";
      changeLevel(sheet, 2);
      sheet.growths = [["体力"]];
      sheet.checkExtra.体力 = 10;
      sheet.diceExtra.体力 = 1;
      sheet.derivedExtra.物D = 100;
      sheet.battleExtra.命中 = 1000;
      sheet.handItems = [];
      sheet.accessories[0]!.effects = [
        { ...emptyItemEffect(), bonuses: [{ target: "命中", value: 1 }, { target: "体力判定", value: 2 }] },
        { ...emptyItemEffect(), bonuses: [{ target: "魔法攻撃の対象", value: 1 }] },
      ];
    });
    expect(json).toMatchObject({
      level: "2",
      lifeMultiplier: "3",
      ability体力: "5",
      check体力: "17",
      dice体力: "3",
      derived物D: "103",
      battle命中: "1005",
      total命中: "1006",
      dice命中: "3",
      ability敏捷: "0",
      total装甲: "0",
      move簡易移動: "1",
      move戦闘移動: "4",
      move全力移動: "10",
      attackBonus物理攻撃の距離: "0",
      attackBonus物理攻撃の対象: "0",
      attackBonus物理ランク: "0",
      attackBonus魔法攻撃の距離: "0",
      attackBonus魔法攻撃の対象: "1",
      attackBonus魔法ランク: "0",
      talentFrames1Level: "1",
      talentFrames1Kind: "種族",
      talentFrames7Level: "2",
      talentFrames7Kind: "選択",
    });
  });

  it("武器ごとの値は、その武器だけを装備した時の武器攻撃の値", () => {
    const weapon = (kind: "肉弾武器" | "射撃武器", check: number, damage: number) => ({
      ...emptyHandItem({ kind }),
      check,
      modifiers: { damage, initiative: 0 },
    });
    const json = jsonWith((sheet) => {
      sheet.handItems = [weapon("肉弾武器", 1, 2), weapon("肉弾武器", 10, 20), emptyHandItem({ kind: "盾" })];
      sheet.equipsMultipleWeapons = true;
    });
    expect(json).toMatchObject({
      total命中: "11",
      total物D: "22",
      handItems1ModifiersCheck: "1",
      handItems1Check: "1",
      handItems1Damage: "2",
      handItems1UsedInTotals: "1",
      handItems2Check: "10",
      handItems2Damage: "20",
    });
    for (const name of ["Check", "Damage", "UsedInTotals"]) {
      expect(json).not.toHaveProperty(`handItems3${name}`);
    }
    const split = jsonWith((sheet) => {
      sheet.handItems = [weapon("肉弾武器", 1, 2), weapon("射撃武器", 10, 20)];
      sheet.equipsMultipleWeapons = true;
    });
    expect(split).toMatchObject({ total肉弾命中: "1", total射撃命中: "10", total肉弾物D: "2" });
    expect(split).not.toHaveProperty("total命中");
  });
});

it("コマに書く紹介は、メモのほかは書式を除く", () => {
  const sheet = newSheet();
  changeLevel(sheet, 2);
  Object.assign(sheet.profile, { 年齢: "17", 性別: "**男**" });
  sheet.mainTitle.name = "主";
  sheet.subTitle.name = "|副《ふく》";
  sheet.memo = "**前**\n//覚え書き\n後";
  expect(sheetOutput.introductionOf(sheet)).toEqual({
    items: [
      { label: "年齢", value: "17" },
      { label: "性別", value: "男" },
      { label: "種族", value: "" },
      { label: "世界干渉LV", value: "2" },
      { label: "称号", value: "主／副" },
    ],
    lines: ["17 / 男 / ", "主 / 副"],
    note: "**前**\n//覚え書き\n後",
  });
});

it("計算したものに、パレットのプリセットを入れる", () => {
  expect(sheetOutput.calculate(newSheet()).preset.split("\n").slice(0, 2)).toEqual([
    "◆判定",
    "{体力判定ダイス}D6+{体力判定}>=? 【体力】判定",
  ]);
});

it("コマのステータスを、出力するものだけ書く", () => {
  const { unitStatus } = jsonWith((sheet) => (sheet.unit.hiddenStatuses = ["霊紋", "感情"]));
  expect(unitStatus).toEqual([{ 生命力: "3/3" }, { 行動値: "5" }]);
});
