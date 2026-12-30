import { expect, it } from "vitest";
import { fixedStatuses, paletteVariables, presetPalette } from "../../src/kamigakari/palette";
import { emptyHandItem, newSheet } from "../../src/kamigakari/sheet";
import type { SheetContent } from "../../src/kamigakari/sheet";
import { totalsOf } from "../../src/kamigakari/totals";
import { presetOf, variableLines } from "../../src/sheet/palette";
import { readUnitSettings } from "../../src/sheet/unit";

/** デフォルト変数を使うかの設定に従う、シートのプリセットの行 */
function presetLines(sheet: SheetContent, usesVariables: boolean) {
  const totals = totalsOf(sheet);
  const parts = { variables: paletteVariables(totals), preset: presetPalette(totals) };
  return presetOf({ ...readUnitSettings(undefined), usesVariables }, parts).split("\n");
}

function exampleSheet() {
  const sheet = newSheet();
  Object.assign(sheet.race.abilities, { 体力: 1, 敏捷: 2, 知性: 3, 精神: 4, 幸運: 5 });
  sheet.occupationExtra.体力 = 10;
  sheet.diceExtra.幸運 = 1;
  return sheet;
}

/** 肉弾武器と射撃武器を同時に装備したシートを作る */
function armedSheet() {
  const sheet = exampleSheet();
  sheet.handItems = [
    { ...emptyHandItem(), kind: "肉弾武器", check: 10, modifiers: { damage: 20, initiative: 0 } },
    { ...emptyHandItem(), kind: "射撃武器", check: 30, modifiers: { damage: 40, initiative: 0 } },
  ];
  sheet.equipsMultipleWeapons = true;
  return sheet;
}

it("決まったステータスは生命力と霊紋と感情と行動値", () => {
  const sheet = exampleSheet();
  sheet.emotions[0]!.target = "相手だけ";
  sheet.emotions[3]!.feeling = "感情だけ";
  expect(Object.entries(fixedStatuses(sheet, totalsOf(sheet)))).toEqual([
    ["生命力", "8/8"],
    ["霊紋", "22/22"],
    ["感情", "2/7"],
    ["行動値", "7"],
  ]);
});

it("デフォルト変数を決まった順に並べる", () => {
  expect(variableLines(paletteVariables(totalsOf(exampleSheet()))).split("\n")).toEqual([
    "//世界干渉LV=1",
    "//体力=1",
    "//敏捷=2",
    "//知性=3",
    "//精神=4",
    "//幸運=5",
    "//体力判定=11",
    "//体力判定ダイス=2",
    "//敏捷判定=2",
    "//敏捷判定ダイス=2",
    "//知性判定=3",
    "//知性判定ダイス=2",
    "//精神判定=4",
    "//精神判定ダイス=2",
    "//幸運判定=5",
    "//幸運判定ダイス=3",
    "//命中=1",
    "//命中ダイス=2",
    "//回避=2",
    "//回避ダイス=2",
    "//発動=3",
    "//発動ダイス=2",
    "//抵抗=4",
    "//抵抗ダイス=2",
    "//看破=5",
    "//看破ダイス=3",
    "//物D=1",
    "//魔D=2",
    "//行動値=7",
    "//生命力=8",
    "//装甲=0",
    "//結界=0",
    "//簡易移動=1",
    "//戦闘移動=4",
    "//全力移動=12",
  ]);
});

it("武器の種別ごとに分けた総計は変数も分ける", () => {
  const names = paletteVariables(totalsOf(armedSheet())).map(({ name, value }) => `${name}=${value}`);
  expect(names.filter((name) => /命中|物D/.test(name))).toEqual([
    "肉弾命中=11",
    "射撃命中=31",
    "命中ダイス=2",
    "肉弾物D=21",
    "射撃物D=41",
  ]);
});

it.each([
  {
    usesVariables: false,
    lines: [
      "2D6+11>=? 【体力】判定",
      "2D6+2>=? 【敏捷】判定",
      "2D6+3>=? 【知性】判定",
      "2D6+4>=? 【精神】判定",
      "3D6+5>=? 【幸運】判定",
      "2D6+1>=? 【命中】判定",
      "2D6+2>? 【回避】判定",
      "2D6+3>=? 【発動】判定",
      "2D6+4>? 【抵抗】判定",
      "3D6+5>? 【看破】判定",
      "C(*+1) 物理ダメージ",
      "C(*+2) 魔法ダメージ",
    ],
  },
  {
    usesVariables: true,
    lines: [
      "{体力判定ダイス}D6+{体力判定}>=? 【体力】判定",
      "{敏捷判定ダイス}D6+{敏捷判定}>=? 【敏捷】判定",
      "{知性判定ダイス}D6+{知性判定}>=? 【知性】判定",
      "{精神判定ダイス}D6+{精神判定}>=? 【精神】判定",
      "{幸運判定ダイス}D6+{幸運判定}>=? 【幸運】判定",
      "{命中ダイス}D6+{命中}>=? 【命中】判定",
      "{回避ダイス}D6+{回避}>? 【回避】判定",
      "{発動ダイス}D6+{発動}>=? 【発動】判定",
      "{抵抗ダイス}D6+{抵抗}>? 【抵抗】判定",
      "{看破ダイス}D6+{看破}>? 【看破】判定",
      "C(*+{物D}) 物理ダメージ",
      "C(*+{魔D}) 魔法ダメージ",
    ],
  },
])("プリセットはデフォルト変数を使うかが $usesVariables の時の形で並ぶ", ({ usesVariables, lines }) => {
  expect(presetLines(exampleSheet(), usesVariables)).toEqual(lines);
});

it.each([
  {
    usesVariables: false,
    lines: [
      "2D6+11>=? 【命中】判定（肉弾）",
      "2D6+31>=? 【命中】判定（射撃）",
      "C(*+21) 物理ダメージ（肉弾）",
      "C(*+41) 物理ダメージ（射撃）",
    ],
  },
  {
    usesVariables: true,
    lines: [
      "{命中ダイス}D6+{肉弾命中}>=? 【命中】判定（肉弾）",
      "{命中ダイス}D6+{射撃命中}>=? 【命中】判定（射撃）",
      "C(*+{肉弾物D}) 物理ダメージ（肉弾）",
      "C(*+{射撃物D}) 物理ダメージ（射撃）",
    ],
  },
])("肉弾武器と射撃武器を分けた時は命中と物理ダメージの行も分ける（変数は $usesVariables）", ({ usesVariables, lines }) => {
  expect(presetLines(armedSheet(), usesVariables).filter((line) => /命中|物理/.test(line))).toEqual(lines);
});
