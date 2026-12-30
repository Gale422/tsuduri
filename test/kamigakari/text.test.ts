import { expect, it } from "vitest";
import {
  changeLevel,
  emptyBonus,
  emptyHandItem,
  emptyItemEffect,
  emptyTalent,
  newSheet,
} from "../../src/kamigakari/sheet";
import type { SheetContent } from "../../src/kamigakari/sheet";
import { sheetTextOf } from "../../src/kamigakari/text";
import { placeOf } from "./talent-places";

/** テキスト形式の文を、見出しから引くものにする。いちばん上の見出しのない部分は空の文字列から引く */
function sectionsOf(sheet: SheetContent): Record<string, string[]> {
  const [first = "", ...rest] = `\n\n${sheetTextOf(sheet)}`.split(/\n\n■(.+)■\n/);
  const sections: Record<string, string[]> = { "": first.trim().split("\n") };
  for (let index = 0; index < rest.length; index += 2) {
    sections[rest[index]!] = rest[index + 1]!.split("\n");
  }
  return sections;
}

it("書いた値を、画面と同じ見出しの下に、書いた文字のまま並べる", () => {
  const sheet = newSheet();
  Object.assign(sheet, { name: "**名**", kana: "な", epithet: "二つ名", memo: "一行目\n\n二行目" });
  changeLevel(sheet, 2);
  Object.assign(sheet.regulation, { method: "exp", exp: 300 });
  sheet.lifeMultiplier = { changed: true, value: 7 };
  sheet.equipsMultipleWeapons = true;
  Object.assign(sheet.race, { name: "人", abilityType: "戦士" });
  sheet.race.abilities.体力 = 6;
  Object.assign(sheet.profile, { 年齢: "17", 性別: "女" });
  sheet.lifePath.経緯 = { name: "偶然", description: "石を拾った" };
  Object.assign(sheet.mainTitle, { name: "主", type: "A" });
  sheet.acquiredTitles = [{ name: "三", type: "B", level: "5" }];
  sheet.talentFrames[0]!.talents = [
    {
      ...emptyTalent(),
      mark: "●",
      name: "《技》",
      timing: "攻撃",
      cost: "奇",
      changedCosts: ["偶"],
      alternativeCosts: ["ゾロ目"],
      effect: "足す",
    },
    { ...emptyTalent(), name: "《足した技》", limit: "―" },
  ];
  sheet.talentCandidates = [placeOf("《候補の技》")];
  sheet.handItems = [
    {
      ...emptyHandItem({ kind: "射撃武器" }),
      name: "銃",
      marked: true,
      equipped: false,
      memo: "重い",
      modifiers: { damage: 3, initiative: "" },
    },
  ];
  Object.assign(sheet.accessories[0]!, {
    name: "輪",
    part: "手",
    price: 500,
    effects: [
      {
        name: "守",
        description: "固い",
        limit: "1戦闘中1回",
        price: 300,
        bonuses: [
          { target: "装甲", value: 2 },
          { target: "魔法攻撃の距離", value: 1 },
          { target: "魔法ランク", value: -1 },
          emptyBonus(),
        ],
      },
      { ...emptyItemEffect(), name: "飾り" },
    ],
  });
  sheet.belongings = [
    { name: "紐", count: 1, kind: "", price: "", effect: "" },
    { name: "薬", count: 2, kind: "消耗", price: 100, effect: "回復" },
  ];
  sheet.emotions[3] = { target: "宿敵", feeling: "対抗心" };
  sheet.connections = [{ name: "主人", relation: "取引先", memo: "安い" }];

  const { 能力値: abilities, ...sections } = sectionsOf(sheet);
  expect(sections).toEqual({
    "": [
      "キャラクター名：**名**",
      "ふりがな：な",
      "二つ名：二つ名",
      "種族：人",
      "能力値タイプ：戦士",
      "種別：人型",
      "種族特典：",
      "表の職業：",
      "組織：",
      "年齢：17",
      "性別：女",
      "身長：",
      "体重：",
      "世界干渉LV：2",
      "使用した経験値：100",
      "残りの経験値：200",
      "経験値の総計：300",
    ],
    称号: [" / 称号 / 取得LV", "メイン称号 / 主A / ", "サブ称号 /  / ", "3つ目の称号 / 三B / 5"],
    ライフパス: [
      " / 名称 / 説明",
      "経緯 / 偶然 / 石を拾った",
      "霊紋の位置 /  / ",
      "霊紋の形状 /  / ",
      "目的 /  / ",
    ],
    装備品: [
      "武器を2つ以上装備できるタレントを取得済み",
      "※銃 / 射撃武器・片手 / 物D：3 / 戦闘値の物D：足さない / 備考：重い / 未装備",
      "輪 / 部位：手 / 価格：500G",
      "　守：固い / 装甲：2 / 魔法攻撃の距離：1 / 魔法ランク：-1 / 制限：1戦闘中1回 / 価格：300G",
      "　飾り",
    ],
    タレント: [
      " / 名称 / タイミング / 距離 / 対象 / コスト / 制限 / 取得元 / 参照 / 効果",
      "作成時の種族タレント / ●《技》 / 攻撃 /  /  / 奇 → 偶 代替 ゾロ目 /  /  /  / 足す",
      "┗ / 《足した技》 /  /  /  /  / ― /  /  / ",
    ],
    所持金: ["5,000G"],
    所持品: [
      "［消耗］",
      "名称 / 個数 / 価格 / 効果",
      "薬 / 2 / 100G / 回復",
      "［種別なし］",
      "名称 / 個数 / 価格 / 効果",
      "紐 / 1 /  / ",
    ],
    感情: [" / 相手 / 感情", "④ / 宿敵 / 対抗心"],
    コネクション: ["名前 / 関係 / 備考", "主人 / 取引先 / 安い"],
    "容姿・経歴・その他メモ": ["一行目", "", "二行目"],
  });
  expect(abilities).toContain("体力 / 6 / 0 / 0 / 0 / 6 / 0 / 0 / 0 / 6 / 2 / 0 / 2D");
  expect(abilities).toContain("生命力のLVの倍率：7");
  expect(abilities).toContain("霊力の上限：4");
  expect(abilities).toContain("全力移動 / 10 / 0 / 0 / 10マス");
  expect(abilities!.slice(abilities!.indexOf("装備品の修正")).slice(0, 4)).toEqual([
    "装備品の修正",
    " / 距離 / 対象 / ランク",
    "物理攻撃 / ＋0マス / ＋0体 / ＋0",
    "魔法攻撃 / ＋1マス / ＋0体 / −1",
  ]);
  expect(abilities).toContain("＝ 総計 / 6 / 0 / 0 / 0 / 0 / 3 / 0 / 5 / 20 / 2 / 0");
});

it("何も書いていない表は「なし」にする", () => {
  const none = ["なし"];
  expect(sectionsOf(newSheet())).toMatchObject({
    装備品: none,
    タレント: none,
    所持品: none,
    感情: none,
    コネクション: none,
  });
});
