import { describe, expect, it } from "vitest";
import { fixedStatuses, paletteVariables, presetPalette } from "../../src/kamigakari/palette";
import { emptyHandItem, emptyTalent, newSheet } from "../../src/kamigakari/sheet";
import type { HandItem, SheetContent, Talent } from "../../src/kamigakari/sheet";
import { totalsOf } from "../../src/kamigakari/totals";
import { presetOf, variableLines } from "../../src/sheet/palette";
import { readUnitSettings } from "../../src/sheet/unit";

/** デフォルト変数を使うかの設定に従う、シートのプリセットの行。見出しの行ごとに分ける */
function presetSections(sheet: SheetContent, usesVariables = false) {
  const totals = totalsOf(sheet);
  const parts = { variables: paletteVariables(totals), preset: presetPalette(sheet, totals) };
  const text = presetOf({ ...readUnitSettings(undefined), usesVariables }, parts);
  return Object.fromEntries(
    text.split("\n\n").map((section) => {
      const [heading, ...lines] = section.split("\n");
      return [heading!, lines];
    }),
  );
}

function exampleSheet() {
  const sheet = newSheet();
  Object.assign(sheet.race.abilities, { 体力: 1, 敏捷: 2, 知性: 3, 精神: 4, 幸運: 5 });
  sheet.occupationExtra.体力 = 10;
  sheet.diceExtra.幸運 = 1;
  return sheet;
}

/** タレントを 1 つずつ置いた枠を作る */
const framesOf = (...talents: Partial<Talent>[]): SheetContent["talentFrames"] =>
  talents.map((talent) => ({
    level: 1,
    kind: "選択",
    talents: [{ ...emptyTalent(), ...talent }],
  }));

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
    "//主能力値=5",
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

describe("プリセットの見出し", () => {
  const always = ["◆判定", "◆受動判定", "◆能動判定"];
  it.each([
    {
      title: "名称のある武器とタレントがなければ",
      sheet: newSheet(),
      headings: [...always, "◆霊力と霊紋", "◆表"],
    },
    {
      title: "名称のある武器とタレントがあれば",
      sheet: {
        ...newSheet(),
        handItems: [{ ...emptyHandItem(), name: "剣" }],
        talentFrames: framesOf({ name: "技" }),
      },
      headings: [...always, "◆武器", "◆霊力と霊紋", "◆タレント", "◆表"],
    },
  ])("$title $headings", ({ sheet, headings }) => {
    expect(Object.keys(presetSections(sheet))).toEqual(headings);
  });
});

it.each([
  {
    usesVariables: false,
    sections: {
      "◆判定": [
        "2D6+11>=? 【体力】判定",
        "2D6+2>=? 【敏捷】判定",
        "2D6+3>=? 【知性】判定",
        "2D6+4>=? 【精神】判定",
        "3D6+5>=? 【幸運】判定",
      ],
      "◆受動判定": [
        "2D6+2>? 【回避】判定",
        "2D6+4>? 【抵抗】判定",
        "3D6+5>? 【看破】判定",
        "C(-7) 受ける物理ダメージ",
        "C((-7)/2U) 受ける物理ダメージ（半減）",
        "C(-8) 受ける魔法ダメージ",
        "C((-8)/2U) 受ける魔法ダメージ（半減）",
      ],
      "◆能動判定": [
        "2D6+1>=? 【命中】判定",
        "2D6+3>=? 【発動】判定",
        "C(*+1) 物理ダメージ",
        "C(*+2) 魔法ダメージ",
      ],
      "◆霊力と霊紋": [
        "6B6 霊力回復",
        "1D6 物理超越のコスト（上限3D）",
        "2D6 生命燃焼のコスト（生命力は1になる）",
        "2D6 概念破壊のコスト",
        "1D6 概念破壊の上昇ランク",
      ],
      "◆表": ["ET 感情表", "RT 霊紋消費の代償表"],
    },
  },
  {
    usesVariables: true,
    sections: {
      "◆判定": [
        "{体力判定ダイス}D6+{体力判定}>=? 【体力】判定",
        "{敏捷判定ダイス}D6+{敏捷判定}>=? 【敏捷】判定",
        "{知性判定ダイス}D6+{知性判定}>=? 【知性】判定",
        "{精神判定ダイス}D6+{精神判定}>=? 【精神】判定",
        "{幸運判定ダイス}D6+{幸運判定}>=? 【幸運】判定",
      ],
      "◆受動判定": [
        "{回避ダイス}D6+{回避}>? 【回避】判定",
        "{抵抗ダイス}D6+{抵抗}>? 【抵抗】判定",
        "{看破ダイス}D6+{看破}>? 【看破】判定",
        "C(-{装甲}) 受ける物理ダメージ",
        "C((-{装甲})/2U) 受ける物理ダメージ（半減）",
        "C(-{結界}) 受ける魔法ダメージ",
        "C((-{結界})/2U) 受ける魔法ダメージ（半減）",
      ],
      "◆能動判定": [
        "{命中ダイス}D6+{命中}>=? 【命中】判定",
        "{発動ダイス}D6+{発動}>=? 【発動】判定",
        "C(*+{物D}) 物理ダメージ",
        "C(*+{魔D}) 魔法ダメージ",
      ],
      "◆霊力と霊紋": [
        "6B6 霊力回復",
        "1D6 物理超越のコスト（上限3D）",
        "2D6 生命燃焼のコスト（生命力は{体力}になる）",
        "2D6 概念破壊のコスト",
        "1D6 概念破壊の上昇ランク",
      ],
      "◆表": ["ET 感情表", "RT 霊紋消費の代償表"],
    },
  },
])("プリセットはデフォルト変数を使うかが $usesVariables の時の形で並ぶ", ({ usesVariables, sections }) => {
  const sheet = { ...exampleSheet(), spiritLimit: 6 };
  Object.assign(sheet.totalExtra, { 装甲: 7, 結界: 8 });
  expect(presetSections(sheet, usesVariables)).toEqual(sections);
});

it("肉弾武器と射撃武器を分けた時は命中と物理ダメージの行も分ける", () => {
  const active = presetSections(armedSheet(), true)["◆能動判定"]!;
  expect(active.filter((line) => /命中|物理/.test(line))).toEqual([
    "{命中ダイス}D6+{肉弾命中}>=? 【命中】判定（肉弾）",
    "{命中ダイス}D6+{射撃命中}>=? 【命中】判定（射撃）",
    "C(*+{肉弾物D}) 物理ダメージ（肉弾）",
    "C(*+{射撃物D}) 物理ダメージ（射撃）",
  ]);
});

describe("武器のプリセット", () => {
  const sword: HandItem = {
    ...emptyHandItem(),
    name: "剣",
    kind: "肉弾武器",
    range: "近接状態",
    target: "1体",
    check: 10,
    modifiers: { damage: 20, initiative: 0 },
  };
  const wand: HandItem = {
    ...emptyHandItem(),
    name: "杖",
    kind: "魔法武器",
    range: "5マス",
    target: "範囲",
    resist: "半減",
    attribute: "火",
    rank: "2",
    check: 30,
    modifiers: { damage: 40, initiative: 0 },
  };
  const linesOf = (handItems: HandItem[], usesVariables = false) =>
    presetSections({ ...exampleSheet(), handItems, equipsMultipleWeapons: true }, usesVariables)[
      "◆武器"
    ];

  it.each([
    {
      title: "肉弾武器は命中と物理ダメージ",
      weapon: sword,
      lines: [
        "剣[距離:近接状態][対象:1体]",
        "2D6+11>=? 【命中】判定 剣",
        "C(*+21) 物理ダメージ 剣",
      ],
    },
    {
      title: "射撃武器も命中と物理ダメージ",
      weapon: { ...sword, name: "銃", kind: "射撃武器" as const },
      lines: [
        "銃[距離:近接状態][対象:1体]",
        "2D6+11>=? 【命中】判定 銃",
        "C(*+21) 物理ダメージ 銃",
      ],
    },
    {
      title: "魔法武器は発動と魔法ダメージ",
      weapon: wand,
      lines: [
        "杖[距離:5マス][対象:範囲][抵抗:半減][属性:火][ランク:2]",
        "2D6+33>=? 【発動】判定 杖",
        "C(*+42) 魔法ダメージ 杖",
      ],
    },
    {
      title: "空の欄は書かない",
      weapon: { ...wand, range: "", resist: "", attribute: "" },
      lines: [
        "杖[対象:範囲][ランク:2]",
        "2D6+33>=? 【発動】判定 杖",
        "C(*+42) 魔法ダメージ 杖",
      ],
    },
  ])("$title", ({ weapon, lines }) => {
    expect(linesOf([weapon])).toEqual(lines);
  });

  it("名称のある武器ごとに、その武器だけを使う時の値を数で書く", () => {
    const spare = {
      ...sword,
      name: "予備",
      equipped: false,
      check: 12,
      modifiers: { damage: 22, initiative: 0 },
    };
    const shield: HandItem = { ...emptyHandItem(), name: "盾", kind: "盾" };
    expect(linesOf([sword, { ...sword, name: "" }, shield, spare], true)).toEqual([
      "剣[距離:近接状態][対象:1体]",
      "{命中ダイス}D6+11>=? 【命中】判定 剣",
      "C(*+21) 物理ダメージ 剣",
      "予備[距離:近接状態][対象:1体]",
      "{命中ダイス}D6+13>=? 【命中】判定 予備",
      "C(*+23) 物理ダメージ 予備",
    ]);
  });
});

describe("タレントのプリセット", () => {
  const linesOf = (...talents: Partial<Talent>[]) =>
    presetSections({ ...newSheet(), talentFrames: framesOf(...talents) })["◆タレント"];

  it("名称のあるタレントを、タイミングごとの小見出しに決まった順で並べる", () => {
    const timings = ["常時", "", "特殊", "終了", "自由", "防御", "攻撃", "準備", "開始", "攻撃"];
    const talents = timings.map((timing, index) => ({ name: `技${index}`, timing }));
    const names = linesOf(...talents, { timing: "攻撃", effect: "名称がない" })!.map((line) =>
      line.replace(/\[.*/, ""),
    );
    expect(names).toEqual([
      ...["■【開始】", "≪技8≫"],
      ...["■【準備】", "≪技7≫"],
      ...["■【攻撃】", "≪技6≫", "≪技9≫"],
      ...["■【防御】", "≪技5≫"],
      ...["■【終了】", "≪技3≫"],
      ...["■【特殊】", "≪技2≫"],
      ...["■【常時】", "≪技0≫"],
      ...["■【その他】", "≪技1≫", "≪技4≫"],
    ]);
  });

  it("2 つのタイミングをつないだタレントは、それぞれの小見出しに並べる", () => {
    const line = "≪技≫[タイミング:開始／特殊]";
    expect(linesOf({ name: "技", timing: "開始／特殊" })).toEqual([
      "■【開始】",
      line,
      "■【特殊】",
      line,
    ]);
  });

  it.each([
    {
      title: "書いた欄を全部並べる",
      talent: {
        range: "7マス",
        target: "1体",
        cost: "奇",
        changedCosts: ["偶"],
        alternativeCosts: ["6"],
        limit: "1ターン中1回",
        effect: "架空の効果",
      },
      line: "≪技≫[タイミング:攻撃][距離:7マス][対象:1体][コスト:奇 → 偶 代替 6][制限:1ターン中1回] 架空の効果",
    },
    {
      title: "空の欄と、制限がないことは書かない",
      talent: { target: "1体", limit: "―" },
      line: "≪技≫[タイミング:攻撃][対象:1体]",
    },
  ])("$title", ({ talent, line }) => {
    expect(linesOf({ name: "技", timing: "攻撃", ...talent })).toEqual(["■【攻撃】", line]);
  });
});
