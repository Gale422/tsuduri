import { describe, expect, it, vi } from "vitest";
import { combatNames, moveNames } from "../../../src/kamigakari/terms";
import { drag } from "../../dragging";
import { openPage } from "./page";

const several = "武器を2つ以上装備できるタレント（《両手利き》など）を取得済み";

/** index 番目の装備品の、追加効果のほかの欄の名前 */
function fieldNames({ page }: ReturnType<typeof openPage>, index: number) {
  const inputs = page.findAll("#equipment article")[index]!.findAll(":is(input, select, textarea):not(.effect *)");
  return new Set(inputs.map((input) => input.attributes("aria-label")));
}

describe("装備品の欄", () => {
  const common = [
    "装備",
    "武器・盾の種別",
    "武器・盾の用法",
    "武器・盾の名称",
    "武器・盾の備考",
    "武器・盾の価格",
    "武器・盾の参照",
  ];
  const physical = ["武器の距離", "武器の対象", "武器の命中", "武器の物D", "武器の行動値"];
  const magical = [
    "武器の距離",
    "武器の対象",
    "武器の抵抗",
    "武器の属性",
    "武器のランク",
    "武器の発動",
    "武器の魔D",
    "武器の行動値",
  ];

  it.each([
    { kind: "肉弾武器", names: [...physical, "武器の形状"] },
    { kind: "射撃武器", names: [...physical, "名称の※"] },
    { kind: "魔法武器", names: magical },
    { kind: "盾", names: ["盾の回避", "盾の行動値", "盾の装甲", "盾の結界"] },
  ])("$kind だけの欄は $names", async ({ kind, names }) => {
    const page = openPage();
    await page.choose("武器・盾の種別", kind);
    expect(fieldNames(page, 0)).toEqual(new Set([...common, ...names]));
  });

  it("鎧と装飾の欄", () => {
    const page = openPage();
    expect([fieldNames(page, 2), fieldNames(page, 3)]).toEqual([
      new Set([
        "装備",
        "鎧の名称",
        "鎧の回避",
        "鎧の行動値",
        "鎧の装甲",
        "鎧の結界",
        "鎧の備考",
        "鎧の価格",
        "鎧の参照",
      ]),
      new Set(["装備", "装飾の部位", "装飾の名称", "装飾の備考", "装飾の価格", "装飾の参照"]),
    ]);
  });

  it("種別を替えると命中と発動と物D と魔D は同じ値を引き継ぐ", async () => {
    const { choose, values, write } = openPage();
    await write("武器の命中", "3");
    await write("武器の物D", "4");
    await choose("武器・盾の種別", "魔法武器");
    const magic = [values("武器の発動"), values("武器の魔D")];
    await choose("武器・盾の種別", "射撃武器");
    expect([magic, [values("武器の命中"), values("武器の物D")]]).toEqual([
      [["3"], ["4"]],
      [["3"], ["4"]],
    ]);
  });

  it("種別を替えて戻すと出なくなった欄の値も戻る", async () => {
    const { choose, footer, values, write } = openPage();
    await write("盾の装甲", "2");
    await choose("武器・盾の種別", "肉弾武器", 1);
    const without = footer().装甲;
    await choose("武器・盾の種別", "盾", 1);
    expect([without, values("盾の装甲"), footer().装甲]).toEqual(["0", ["2"], "2"]);
  });

  it("両片手の武器は、今の装備方法の組の値を使う", async () => {
    const { choose, fields, footer, values, write } = openPage();
    await write("武器の物D", "4");
    await choose("武器・盾の用法", "両片手");
    await write("武器の物D（両手）", "9");
    const grips = fields("装備方法")[0]!.findAll("option").map((option) => option.text());
    const oneHand = [values("武器の物D（片手）"), footer().物D];
    await choose("装備方法", "両手");
    const bothHands = footer().物D;
    await choose("武器・盾の用法", "両手");
    expect([grips, oneHand, bothHands, values("武器の物D"), footer().物D]).toEqual([
      ["片手", "両手"],
      [["4"], "4"],
      "9",
      ["4"],
      "4",
    ]);
  });

  it("名称の※が「あり」の時は戦闘値の物D を足すかを選ぶ", async () => {
    const { choose, fields, footer, write } = openPage();
    const choicesOf = (name: string) =>
      fields(name).map((select) => select.findAll("option").map((option) => option.text()));
    await write("物Dの副能力値のタレント他", "10");
    await choose("武器・盾の種別", "射撃武器");
    await write("武器の物D", "5");
    const states = [[choicesOf("名称の※"), choicesOf("戦闘値の物D"), footer().物D]];
    await choose("名称の※", "あり");
    states.push([choicesOf("名称の※"), choicesOf("戦闘値の物D"), footer().物D]);
    await choose("戦闘値の物D", "足す");
    const added = footer().物D;
    await choose("戦闘値の物D", "足さない");
    expect([states, added, footer().物D]).toEqual([
      [
        [[["なし", "あり"]], [], "15"],
        [[["なし", "あり"]], [["足さない", "足す"]], "※5"],
      ],
      "15",
      "※5",
    ]);
  });
});

describe("装備品の増減", () => {
  it.each([
    { name: "武器・盾", count: 2, copied: 0 },
    { name: "鎧", count: 1, copied: 2 },
    { name: "装飾", count: 2, copied: 3 },
  ])("$name を追加と複製と削除で増減できる", async ({ name, count, copied }) => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const { press, values, write } = openPage();
    const blanks = Array<string>(count - 1).fill("");
    await write(`${name}の名称`, "品");
    await press(`${name}を追加`);
    await press("複製", copied);
    const added = values(`${name}の名称`);
    await press(`${name}を削除`);
    expect([added, values(`${name}の名称`)]).toEqual([
      ["品", ...blanks, "", "品"],
      [...blanks, "", "品"],
    ]);
  });

  it("追加した武器は片手の肉弾武器で追加した装飾は空の追加効果を 1 つ持つ", async () => {
    const { press, values } = openPage();
    await press("武器・盾を追加");
    await press("装飾を追加");
    expect([values("武器・盾の種別")[2], values("武器・盾の用法")[2]]).toEqual(["肉弾武器", "片手"]);
    expect(values("追加効果の名称")).toEqual(["", "", ""]);
  });

  it("追加効果と修正をいくつでも足せて消せる", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const { press, values, write } = openPage();
    await press("＋ 追加効果を足す");
    await press("＋ 追加効果を足す");
    await write("追加効果の名称", "一");
    await write("追加効果の名称", "二", 1);
    await press("＋ 修正");
    const added = [values("追加効果の名称"), values("修正の値").length];
    await press("修正を削除");
    await press("追加効果を削除");
    expect([added, values("追加効果の名称"), values("修正の値").length]).toEqual([
      [["一", "二", "", ""], 5],
      ["二", "", ""],
      3,
    ]);
  });
});

describe("追加効果の並べ替え", () => {
  /** 肉弾武器の追加効果を「一」「二」「三」、装飾の追加効果を「甲」と「」にした画面を開く */
  async function openWithEffects() {
    const page = openPage();
    for (const [index, name] of ["一", "二", "三", "甲"].entries()) {
      if (index < 3) await page.press("＋ 追加効果を足す");
      await page.write("追加効果の名称", name, index);
    }
    return {
      ...page,
      names: () => page.values("追加効果の名称").join(" "),
      effects: () => page.page.findAll("#equipment .effect"),
      handle: (index: number) => page.field("追加効果をドラッグで並べ替え", index),
    };
  }

  it.each([
    { from: 0, to: 2, result: "二 三 一 甲 " },
    { from: 0, to: 3, result: "一 二 三 甲 " },
  ])("$from 番目を $to 番目へドラッグすると、同じ装備品の中だけで動いて $result", async ({ from, to, result }) => {
    const { effects, handle, names } = await openWithEffects();
    await drag(handle(from), effects()[to]!);
    expect(names()).toBe(result);
  });

  it("ドラッグハンドルで下の矢印キーを押すと、1 つ下へ動かして、動かしたものを選んだままにする", async () => {
    const { handle, names } = await openWithEffects();
    handle(0).element.focus();
    await handle(0).trigger("keydown", { key: "ArrowDown" });
    await vi.waitFor(() => expect(document.activeElement).toBe(handle(1).element));
    expect(names()).toBe("二 一 三 甲 ");
  });

  it("名称から修正までの全部の欄が一緒に動く", async () => {
    const { choose, effects, handle, write } = await openWithEffects();
    const written = { 名称: "守", 効果: "固い", 制限: "1戦闘中1回", 価格: "300" };
    for (const [name, text] of Object.entries(written)) await write(`追加効果の${name}`, text);
    await choose("修正する値", "装甲");
    await write("修正の値", "2");
    const valuesOf = (index: number) =>
      effects()[index]!.findAll<HTMLInputElement>("input, select, textarea").map(({ element }) => element.value);
    const before = [0, 1].map(valuesOf);
    expect(before[0]).toEqual(["守", "固い", "1戦闘中1回", "300", "装甲", "2"]);
    await drag(handle(0), effects()[1]!);
    expect([1, 0].map(valuesOf)).toEqual(before);
  });

  it("装備品のドラッグハンドルで追加効果の上へ動かすと、その装備品の所へ動く", async () => {
    const { effects, names, page, values, write } = await openWithEffects();
    await write("武器・盾の名称", "剣");
    await write("武器・盾の名称", "盾", 1);
    const handles = page.findAll('#equipment [aria-label="ドラッグで並べ替え"]');
    await drag(handles[1]!, effects()[1]!);
    expect([values("武器・盾の名称"), names()]).toEqual([["盾", "剣"], "一 二 三 甲 "]);
  });
});

describe("総計", () => {
  it("戦闘値と総計の表は足す値と和を順に出す", async () => {
    const { page, write } = openPage();
    await write("体力の種族", "1");
    await write("命中", "10");
    await write("戦闘値のタレント他の命中", "100");
    await write("武器の命中", "1000");
    await write("総計のその他修正の命中", "10000");
    const rows = page.findAll(".combat-row").map((row) => row.find(".calculated"));
    expect(rows.filter((cell) => cell.exists()).map((cell) => cell.text())).toEqual([
      "1",
      "10",
      "111",
      "1000",
      "11111",
      "2D",
    ]);
  });

  it("フッターに総計とダイス数と移動を出す", async () => {
    const { footer, write } = openPage();
    for (const [index, name] of combatNames.entries()) {
      await write(`総計のその他修正の${name}`, `${index + 1}`);
    }
    await write("敏捷のダイス数の修正", "1");
    expect(footer()).toEqual({
      命中: "2D＋1",
      回避: "3D＋2",
      発動: "2D＋3",
      抵抗: "2D＋4",
      看破: "2D＋5",
      物D: "6",
      魔D: "7",
      行動値: "13",
      生命力: "12",
      装甲: "10",
      結界: "11",
      "戦闘／全力移動": "6／18",
    });
  });

  it("武器を 2 つ以上装備できるチェックで総計に使う武器が変わる", async () => {
    const { choose, field, footer, texts, write } = openPage();
    await choose("武器・盾の種別", "射撃武器", 1);
    await write("武器の物D", "4");
    await write("武器の物D", "5", 1);
    const one = [footer().物D, texts(".total .物理攻撃").at(-1), texts(".attack")];
    await field(several).setValue(true);
    const { 肉弾物D, 射撃物D } = footer();
    expect([one, [肉弾物D, 射撃物D, texts(".total .物理攻撃").at(-1), texts(".attack")]]).toEqual([
      ["4", "物D4", ["武器攻撃命中2D＋0物D4", "この武器だけを装備した時の武器攻撃命中2D＋0物D5"]],
      ["4", "5", "物D肉弾4射撃5", ["武器攻撃命中2D＋0物D4", "武器攻撃命中2D＋0物D5"]],
    ]);
  });

  it("装備のチェックを外した装備品は総計に使わない", async () => {
    const { choose, field, footer, write } = openPage();
    await write("鎧の装甲", "4");
    await choose("修正する値", "装甲");
    await write("修正の値", "1");
    const states = [footer().装甲];
    for (const index of [2, 3]) {
      await field("装備", index).setValue(false);
      states.push(footer().装甲);
    }
    expect(states).toEqual(["5", "1", "0"]);
  });

  it("移動は計算値と装備品と修正の和を出す", async () => {
    const { choose, page, write } = openPage();
    await choose("修正する値", "戦闘移動");
    await write("修正の値", "10");
    await write("戦闘移動の修正", "100");
    const valuesOf = (name: string) => {
      const row = page.findAll("#abilities tbody tr").find((each) => each.text().startsWith(name))!;
      return row.findAll(".calculated").map((cell) => cell.text());
    };
    expect(moveNames.map(valuesOf)).toEqual([
      ["1", "0", "1マス"],
      ["4", "10", "114マス"],
      ["10", "0", "10マス"],
    ]);
  });

  it("攻撃の距離と対象とランクの修正を 1 つの表に出して、武器の欄は書いたままにする", async () => {
    const { choose, press, texts, values, write } = openPage();
    const table = () => texts("#abilities tbody tr").filter((row) => /^..攻撃/.test(row));
    await choose("武器・盾の種別", "魔法武器");
    await write("武器の距離", "4マス");
    await write("武器の対象", "1体");
    await write("武器のランク", "2");
    const before = table();
    await press("＋ 修正");
    await press("＋ 修正");
    for (const [index, target] of ["魔法攻撃の距離", "魔法攻撃の対象", "物理ランク"].entries()) {
      await choose("修正する値", target, index);
      await write("修正の値", `${index + 1}`, index);
    }
    expect([before, table()]).toEqual([
      ["物理攻撃＋0マス＋0体＋0", "魔法攻撃＋0マス＋0体＋0"],
      ["物理攻撃＋0マス＋0体＋3", "魔法攻撃＋1マス＋2体＋0"],
    ]);
    expect(["武器の距離", "武器の対象", "武器のランク"].map((name) => values(name))).toEqual([
      ["4マス"],
      ["1体"],
      ["2"],
    ]);
    expect(texts("#abilities .group")).toContain("装備品の修正");
  });
});
