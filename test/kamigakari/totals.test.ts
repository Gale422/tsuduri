import { describe, expect, it } from "vitest";
import {
  changeLevel,
  emptyAccessory,
  emptyArmor,
  emptyHandItem,
  emptyItemEffect,
  newSheet,
} from "../../src/kamigakari/sheet";
import type { Bonus, HandItem, ItemEffect, SheetContent } from "../../src/kamigakari/sheet";
import {
  abilityNames,
  attackBonusNames,
  combatNames,
  modifierNames,
  moveNames,
} from "../../src/kamigakari/terms";
import type { CombatName, HandItemKind } from "../../src/kamigakari/terms";
import { totalsOf } from "../../src/kamigakari/totals";
import type { Attack, CombatTotal } from "../../src/kamigakari/totals";

/** 新しいシートを change で書き換えて計算する */
function calculate(change: (sheet: SheetContent) => void) {
  const sheet = newSheet();
  change(sheet);
  return totalsOf(sheet);
}

const textOf = ({ name, weapon, value, withoutBattle }: CombatTotal) =>
  `${weapon}${name}${value}${withoutBattle ? "※" : ""}`;

/** シートの names の総計を「命中1 物D4」の形にする */
function totalsText(names: readonly CombatName[], change: (sheet: SheetContent) => void) {
  const { combat } = calculate(change);
  return names.flatMap((name) => combat[name].totals.map(textOf)).join(" ");
}

const effectOf = (target: Bonus["target"], value: number): ItemEffect => ({
  ...emptyItemEffect(),
  bonuses: [{ target, value }],
});

/** 命中か発動の修正と、ダメージの修正と、行動値の修正を書いた武器を作る */
function weaponOf(
  kind: HandItemKind,
  [check, damage, initiative]: [number, number, number],
  more: Partial<HandItem> = {},
): HandItem {
  return { ...emptyHandItem(), kind, check, modifiers: { damage, initiative }, ...more };
}

const sword = weaponOf("肉弾武器", [1, 4, -2]);
const dagger = weaponOf("肉弾武器", [2, 3, -1]);
const bow = weaponOf("射撃武器", [3, 5, -3]);
const staff = weaponOf("魔法武器", [4, 6, -4]);
const shield: HandItem = {
  ...emptyHandItem(),
  kind: "盾",
  values: { 回避: 1, 行動値: -1, 装甲: 2, 結界: 3 },
};

describe("能力値", () => {
  it("主能力値は種族と作成時とタレント他と成長の和", () => {
    const { abilities } = calculate((sheet) => {
      sheet.race.abilities.体力 = 3;
      sheet.creationBonus = "体力";
      sheet.abilityExtra.体力 = 10;
      sheet.growths = [["体力", "敏捷"], ["体力"]];
    });
    expect(abilityNames.map((name) => abilities[name].value)).toEqual([16, 1, 0, 0, 0]);
  });

  it("判定は主能力値と表の職業とタレント他と装備品の和", () => {
    const { abilities } = calculate((sheet) => {
      sheet.race.abilities.精神 = 3;
      sheet.occupationExtra.精神 = 10;
      sheet.checkExtra.精神 = 100;
      sheet.accessories[0]!.effects = [effectOf("精神判定", 1000)];
    });
    expect([abilities.精神.value, abilities.精神.check]).toEqual([3, 1113]);
  });

  it("ダイス数は 2 と修正の和", () => {
    const { abilities } = calculate((sheet) => (sheet.diceExtra.幸運 = 1));
    expect(abilityNames.map((name) => abilities[name].dice)).toEqual([2, 2, 2, 2, 3]);
  });

  it.each([
    { abilities: [4, 6, 8, 10], level: 1, expected: [2, 4, 11, 17] },
    { abilities: [5, 6, 7, 10], level: 2, expected: [3, 4, 11, 21] },
  ])("体力と敏捷と知性と精神が $abilities で世界干渉LV が $level の副能力値は $expected", ({ abilities, level, expected }) => {
    const { derived } = calculate((sheet) => {
      const [体力, 敏捷, 知性, 精神] = abilities as [number, number, number, number];
      Object.assign(sheet.race.abilities, { 体力, 敏捷, 知性, 精神 });
      changeLevel(sheet, level);
    });
    const values = [derived.物D, derived.魔D, derived.行動値, derived.生命力];
    expect(values.map(({ value }) => value)).toEqual(expected);
  });

  it("副能力値にはタレント他を足す", () => {
    const { derived } = calculate((sheet) => (sheet.derivedExtra.行動値 = 10));
    expect(derived.行動値).toEqual({ base: 5, value: 15 });
  });

  it.each([
    { changed: false, value: 5, life: 12 },
    { changed: true, value: 5, life: 20 },
    { changed: true, value: 7, life: 28 },
  ])("生命力の倍率の変更が $changed で欄が $value なら世界干渉LV 4 の生命力は $life", ({ changed, value, life }) => {
    const totals = calculate((sheet) => {
      changeLevel(sheet, 4);
      sheet.lifeMultiplier = { changed, value };
    });
    expect(totals.life).toBe(life);
  });
});

describe("戦闘値と総計", () => {
  it("戦闘値は能力値と戦闘修正とタレント他の和で総計はさらに装備品とその他修正を足す", () => {
    const { combat } = calculate((sheet) => {
      sheet.race.abilities.敏捷 = 1;
      sheet.mainTitle.modifiers.回避 = 10;
      sheet.battleExtra.回避 = 100;
      sheet.armors[0]!.values.回避 = 1000;
      sheet.totalExtra.回避 = 10000;
    });
    const { ability, battle, totals } = combat.回避;
    expect([ability, battle, totals.map(({ gear, value }) => [gear, value])]).toEqual([
      1,
      111,
      [[1000, 11111]],
    ]);
  });

  it("能力値の行は主能力値か同じ名前の副能力値", () => {
    const { combat } = calculate((sheet) =>
      Object.assign(sheet.race.abilities, { 体力: 1, 敏捷: 2, 知性: 3, 精神: 4, 幸運: 5 }),
    );
    expect(modifierNames.map((name) => combat[name].ability)).toEqual([1, 2, 3, 4, 5, 1, 2, 7, 8]);
  });

  it.each([
    { title: "いちばん上の武器だけを使う", several: false, items: [sword, dagger], text: "命中1 物D4 行動値3" },
    { title: "外した武器は使わない", several: false, items: [{ ...sword, equipped: false }, dagger], text: "命中2 物D3 行動値4" },
    { title: "何も書いていない武器は使わない", several: false, items: [emptyHandItem(), dagger], text: "命中2 物D3 行動値4" },
    { title: "追加効果だけを書いた武器も使う", several: false, items: [{ ...emptyHandItem(), effects: [effectOf("命中", 10)] }, dagger], text: "命中10 物D0 行動値5" },
    { title: "今の種別にない欄だけの武器は使わない", several: false, items: [{ ...emptyHandItem(), kind: "魔法武器", shape: "剣" }, dagger], text: "命中2 物D3 行動値4" },
    { title: "種別が違ってもいちばん上だけを使う", several: false, items: [bow, sword], text: "命中3 物D5 行動値2" },
    { title: "2 つ以上装備できれば同じ種別を足す", several: true, items: [sword, dagger], text: "命中3 物D7 行動値2" },
    { title: "2 つ以上装備できれば肉弾と射撃を分ける", several: true, items: [sword, bow], text: "肉弾命中1 射撃命中3 肉弾物D4 射撃物D5 行動値0" },
    { title: "魔法武器の値は命中と物D に足さない", several: true, items: [sword, staff], text: "命中1 物D4 行動値-1" },
  ] satisfies { title: string; several: boolean; items: HandItem[]; text: string }[])(
    "$title",
    ({ several, items, text }) => {
      expect(
        totalsText(["命中", "物D", "行動値"], (sheet) => {
          sheet.handItems = items;
          sheet.equipsMultipleWeapons = several;
        }),
      ).toBe(text);
    },
  );

  it("魔法武器の値は発動と魔D に足す", () => {
    const text = totalsText(["発動", "魔D", "行動値"], (sheet) => (sheet.handItems = [staff]));
    expect(text).toBe("発動4 魔D6 行動値1");
  });

  it.each([
    { title: "盾は武器と一緒に使う", items: [sword, shield], text: "回避1 行動値2 装甲2 結界3" },
    { title: "外した盾は使わない", items: [{ ...shield, equipped: false }], text: "回避0 行動値5 装甲0 結界0" },
    { title: "武器に替えた盾の値は使わない", items: [{ ...shield, kind: "肉弾武器" }], text: "回避0 行動値5 装甲0 結界0" },
    { title: "盾に替えた武器の値は使わない", items: [{ ...sword, kind: "盾" }], text: "回避0 行動値5 装甲0 結界0" },
  ] satisfies { title: string; items: HandItem[]; text: string }[])("$title", ({ items, text }) => {
    const names: CombatName[] = ["回避", "行動値", "装甲", "結界"];
    expect(totalsText(names, (sheet) => (sheet.handItems = items))).toBe(text);
  });

  it("装備中の鎧を全部足す", () => {
    const armor = { ...emptyArmor(), values: shield.values };
    const text = totalsText(["回避", "行動値", "装甲", "結界"], (sheet) => {
      sheet.armors = [armor, armor, { ...armor, equipped: false }];
    });
    expect(text).toBe("回避2 行動値3 装甲4 結界6");
  });

  it.each([
    { usage: "両片手", heldInBothHands: false, text: "物D4 行動値3" },
    { usage: "両片手", heldInBothHands: true, text: "物D9 行動値1" },
    { usage: "片手", heldInBothHands: true, text: "物D4 行動値3" },
    { usage: "両手", heldInBothHands: true, text: "物D4 行動値3" },
  ] as const)("用法が $usage で両手持ちが $heldInBothHands の武器は $text", ({ text, ...grip }) => {
    const item = { ...sword, ...grip, bothHandsModifiers: { damage: 9, initiative: -4 } };
    expect(totalsText(["物D", "行動値"], (sheet) => (sheet.handItems = [item]))).toBe(text);
  });

  it.each([
    { title: "※のない射撃武器は戦闘値を足す", items: [bow], text: "物D15" },
    { title: "※の射撃武器は戦闘値を足さない", items: [{ ...bow, marked: true }], text: "物D5※" },
    { title: "「足す」を選んだ※の射撃武器は戦闘値を足す", items: [{ ...bow, marked: true, addsBattleDamage: true }], text: "物D15" },
    { title: "肉弾武器に替えると※を使わない", items: [{ ...sword, marked: true }], text: "物D14" },
    { title: "肉弾武器の物D には戦闘値を足す", items: [sword, { ...bow, marked: true }], text: "肉弾物D14 射撃物D5※" },
    { title: "射撃武器の 1 つでも足さないなら足さない", items: [{ ...bow, marked: true }, bow], text: "物D10※" },
  ] satisfies { title: string; items: HandItem[]; text: string }[])("$title", ({ items, text }) => {
    const change = (sheet: SheetContent) => {
      sheet.derivedExtra.物D = 10;
      sheet.handItems = items;
      sheet.equipsMultipleWeapons = true;
    };
    expect(totalsText(["物D"], change)).toBe(text);
  });

  it.each(combatNames)("装飾の追加効果は %s の総計に足す", (name) => {
    const valueOf = (value: number) =>
      calculate((sheet) => (sheet.accessories = [{ ...emptyAccessory(), effects: [effectOf(name, value)] }]))
        .combat[name].totals[0]!.value;
    expect(valueOf(3) - valueOf(0)).toBe(3);
  });

  it("修正が同じ追加効果も、総計に使う装備品のものを全部足す", () => {
    const effects = [effectOf("装甲", 2), effectOf("装甲", 2)];
    const text = totalsText(["装甲"], (sheet) => {
      sheet.handItems = [{ ...sword, effects }];
      sheet.armors = [{ ...emptyArmor(), effects }];
      sheet.accessories = [{ ...emptyAccessory(), effects }];
    });
    expect(text).toBe("装甲12");
  });

  it("使わない武器と外した装飾の追加効果は足さない", () => {
    const effects = [effectOf("命中", 10)];
    const text = totalsText(["命中"], (sheet) => {
      sheet.handItems = [sword, { ...dagger, effects }];
      sheet.accessories = [{ ...emptyAccessory(), effects, equipped: false }];
    });
    expect(text).toBe("命中1");
  });

  it("ダイス数は対応する主能力値のダイス数", () => {
    const { dice } = calculate((sheet) =>
      Object.assign(sheet.diceExtra, { 体力: 1, 敏捷: 2, 知性: 3, 精神: 4, 幸運: 5 }),
    );
    expect(dice).toEqual({ 命中: 3, 回避: 4, 発動: 5, 抵抗: 6, 看破: 7 });
  });
});

describe("武器攻撃", () => {
  const charmed = { ...sword, effects: [effectOf("命中", 10)] };

  it.each([
    { title: "使わない武器は、その武器だけを装備した時の値", several: false, items: [charmed, dagger], texts: ["使う 命中12 物D4 1 つなら 命中12 物D4", "替える 命中3 物D3 1 つなら 命中3 物D3"] },
    { title: "同じ種別を合わせた時はどちらも同じ値", several: true, items: [charmed, dagger], texts: ["使う 命中14 物D7 1 つなら 命中12 物D4", "使う 命中14 物D7 1 つなら 命中3 物D3"] },
    { title: "違う種別は分けた値", several: true, items: [charmed, bow, staff], texts: ["使う 命中12 物D4 1 つなら 命中12 物D4", "使う 命中14 物D5 1 つなら 命中4 物D5", "使う 発動4 魔D6 1 つなら 発動4 魔D6"] },
    { title: "盾と何も書いていない武器には出さない", several: false, items: [emptyHandItem(), shield], texts: [undefined, undefined] },
  ])("$title", ({ several, items, texts }) => {
    const { attacks } = calculate((sheet) => {
      sheet.handItems = items;
      sheet.equipsMultipleWeapons = several;
      sheet.accessories = [{ ...emptyAccessory(), effects: [effectOf("命中", 1)] }];
    });
    const valuesOf = ({ check, damage }: Pick<Attack, "check" | "damage">) =>
      `${textOf(check)} ${textOf(damage)}`;
    expect(
      attacks.map(
        (attack) =>
          attack &&
          `${attack.usedInTotals ? "使う" : "替える"} ${valuesOf(attack)} 1 つなら ${valuesOf(attack.alone)}`,
      ),
    ).toEqual(texts);
  });
});

describe("移動", () => {
  it.each([
    { initiative: 4, moves: [1, 3, 9] },
    { initiative: 5, moves: [1, 4, 10] },
    { initiative: 7, moves: [1, 4, 12] },
    { initiative: 8, moves: [1, 5, 13] },
  ])("行動値の総計が $initiative なら簡易移動と戦闘移動と全力移動は $moves", ({ initiative, moves }) => {
    const totals = calculate((sheet) => (sheet.totalExtra.行動値 = initiative - 5));
    expect(moveNames.map((name) => totals.moves[name].value)).toEqual(moves);
  });

  it.each(moveNames)("%s に装備品と修正を足す", (name) => {
    const { moves } = calculate((sheet) => {
      sheet.accessories[0]!.effects = [effectOf(name, 10)];
      sheet.moveExtra[name] = 100;
    });
    expect(moves[name].value - moves[name].base).toBe(110);
  });
});

describe("攻撃の距離と対象とランクの修正", () => {
  it.each(attackBonusNames)("%s だけに、総計に使う装備品の追加効果の修正を全部足す", (name) => {
    const { attackBonuses } = calculate((sheet) => {
      sheet.handItems = [
        { ...bow, equipped: false, effects: [effectOf(name, 100_000)] },
        { ...sword, effects: [effectOf(name, 1), effectOf(name, 10)] },
        { ...staff, effects: [effectOf(name, 100)] },
        { ...shield, effects: [effectOf(name, 1000)] },
        { ...shield, equipped: false, effects: [effectOf(name, 100_000)] },
      ];
      sheet.armors = [
        { ...emptyArmor(), effects: [effectOf(name, 10_000)] },
        { ...emptyArmor(), equipped: false, effects: [effectOf(name, 100_000)] },
      ];
      sheet.accessories = [
        { ...emptyAccessory(), effects: [effectOf(name, -1)] },
        { ...emptyAccessory(), equipped: false, effects: [effectOf(name, 100_000)] },
      ];
    });
    const others = attackBonusNames.filter((other) => other !== name);
    expect([attackBonuses[name], others.map((other) => attackBonuses[other])]).toEqual([
      11_010,
      [0, 0, 0, 0, 0],
    ]);
  });
});

describe("経験値と所持金", () => {
  it.each([
    [1, 0],
    [2, 100],
    [3, 250],
    [4, 450],
    [5, 650],
    [6, 900],
    [7, 1200],
    [8, 1500],
    [9, 1900],
    [10, 2400],
    [11, 2900],
    [12, 3500],
    [13, 4200],
    [14, 5000],
    [15, 5900],
    [16, 6900],
    [17, 8000],
    [18, 9200],
    [19, 10500],
    [20, 12000],
  ])("世界干渉LV %i までに消費する経験値は %i", (level, spent) => {
    expect(calculate((sheet) => changeLevel(sheet, level)).exp.spent).toBe(spent);
  });

  it.each([
    { method: "exp", expected: { gained: 250, spent: 450, rest: -200, next: 200 } },
    { method: "level", expected: { gained: 150, spent: 200, rest: -50, next: 200 } },
  ] as const)("作成方法が $method の時の経験値は $expected", ({ method, expected }) => {
    const { exp } = calculate((sheet) => {
      Object.assign(sheet.regulation, { method, level: 3, exp: 100 });
      sheet.sessions[0]!.exp = "100+20";
      sheet.sessions[1]!.exp = "30";
      changeLevel(sheet, 4);
    });
    expect(exp).toEqual(expected);
  });

  it("所持金はセッション履歴の G と収支履歴の和", () => {
    const { gold } = calculate((sheet) => {
      sheet.sessions[0]!.gold = "1000*2";
      sheet.transactions = "購入::-500";
    });
    expect(gold).toEqual({ sessions: 7000, transactions: -500, total: 6500 });
  });

  it("式の割り算の端数は切り上げる", () => {
    const { exp, gold } = calculate((sheet) => {
      Object.assign(sheet.regulation, { method: "exp", exp: 0 });
      sheet.sessions[0]!.exp = "100/3";
      sheet.sessions[0]!.gold = "1000/3";
      sheet.transactions = "会費::-1000/3 / 分け前::+10/4";
    });
    expect(exp.gained).toBe(34);
    expect(gold).toEqual({ sessions: 5334, transactions: -331, total: 5003 });
  });
});
