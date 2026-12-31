import { describe, expect, it, vi } from "vitest";
import { abilityNames } from "../../../src/kamigakari/terms";
import { openPage } from "./page";

const tooLow = "世界干渉LVを0以下にはできません";
const tooHigh = "世界干渉LVを21以上にはできません";

describe("能力値", () => {
  it("主能力値の表は足す値と和を出す", async () => {
    const { choose, field, texts, write } = openPage();
    await write("世界干渉LV", "2");
    await field("LV2の体力").setValue(true);
    await field("体力の作成時").setValue();
    await write("体力の種族", "3");
    await write("体力の主能力値のタレント他", "10");
    await write("体力の判定の表の職業", "100");
    await write("体力の判定のタレント他", "1000");
    await choose("修正する値", "体力判定");
    await write("修正の値", "10000");
    await write("体力のダイス数の修正", "1");
    expect(texts(".abilities tbody tr:first-child .calculated")).toEqual([
      "1",
      "15",
      "10000",
      "11115",
      "2",
      "3D",
    ]);
  });

  it("作成時は 1 つの主能力値だけに 1 を足す", async () => {
    const { field, texts } = openPage();
    const added = [];
    for (const name of ["体力", "敏捷"]) {
      await field(`${name}の作成時`).setValue();
      added.push(texts(".abilities td.main").join(" "));
    }
    expect(added).toEqual(["1 0 0 0 0", "0 1 0 0 0"]);
  });

  it("主能力値の表の Tab キーは、列ごとに体力から幸運へ進んで、次の列へ移る", async () => {
    const { field } = openPage();
    await field("敏捷の作成時").setValue();
    field("体力の種族").element.focus();
    const passed = [];
    for (let count = 0; count < 12; count++) {
      const focused = document.activeElement!;
      passed.push(focused.getAttribute("aria-label"));
      focused.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    }
    expect(passed).toEqual([
      ...abilityNames.map((name) => `${name}の種族`),
      "敏捷の作成時",
      ...abilityNames.map((name) => `${name}の主能力値のタレント他`),
      "体力の判定の表の職業",
    ]);
  });

  it("副能力値の表は計算値とタレント他の和を出す", async () => {
    const { texts, write } = openPage();
    await write("行動値の副能力値のタレント他", "10");
    expect(texts(".derived .calculated").join(" ")).toBe("0 0 0 0 5 15 3 3");
  });

  it("生命力の倍率を変更すると欄が 5 で出て書き換えられる", async () => {
    const { field, footer, values, write } = openPage();
    const states: unknown[] = [];
    const record = () => states.push([values("生命力のLVの倍率"), footer().生命力]);
    record();
    await field("生命力のLVの倍率を変更").setValue(true);
    record();
    await write("生命力のLVの倍率", "7");
    record();
    expect(states).toEqual([
      [[], "3"],
      [["5"], "5"],
      [["7"], "7"],
    ]);
  });
});

describe("世界干渉LV", () => {
  it.each([
    { from: "1", to: "3", rows: "3 2 1" },
    { from: "3", to: "2", rows: "2 1" },
    { from: "3", to: "1", rows: "1" },
  ])("$from から $to にするとレベルアップの表の行は $rows", async ({ from, to, rows }) => {
    const { texts, values, write } = openPage();
    await write("世界干渉LV", from);
    await write("世界干渉LV", to);
    expect([values("世界干渉LV"), texts("#growth tbody th").join(" ")]).toEqual([[to], rows]);
  });

  it("ボタンで 1 ずつ上げ下げする", async () => {
    const { press, values } = openPage();
    const levels = [];
    for (const step of ["上げる", "上げる", "下げる"]) {
      await press(`世界干渉LV を 1 ${step}`);
      levels.push(...values("世界干渉LV"));
    }
    expect(levels).toEqual(["2", "3", "2"]);
  });

  it.each([
    { text: "0", refusal: tooLow },
    { text: "-1", refusal: tooLow },
    { text: "", refusal: tooLow },
    { text: "21", refusal: tooHigh },
  ])("「$text」にすると断って元の値に戻す", async ({ text, refusal }) => {
    const alert = vi.spyOn(window, "alert").mockReturnValue();
    const { values, write } = openPage();
    await write("世界干渉LV", "2");
    await write("世界干渉LV", text);
    expect([alert.mock.calls, values("世界干渉LV")]).toEqual([[[refusal]], ["2"]]);
  });

  it.each([
    { level: "1", step: "下げる", refusal: tooLow },
    { level: "20", step: "上げる", refusal: tooHigh },
  ])("$level からボタンで $step と断る", async ({ level, step, refusal }) => {
    const alert = vi.spyOn(window, "alert").mockReturnValue();
    const { press, values, write } = openPage();
    await write("世界干渉LV", level);
    await press(`世界干渉LV を 1 ${step}`);
    expect([alert.mock.calls, values("世界干渉LV")]).toEqual([[[refusal]], [level]]);
  });

  it.each([
    {
      level: "3",
      next: "LV4に必要な経験値：200（残り12,050）",
      total: "経験値[総計]12,300−世界干渉LV250＝残り12,050",
    },
    {
      level: "20",
      next: "残りの経験値：300",
      total: "経験値[総計]12,300−世界干渉LV12,000＝残り300",
    },
  ])("世界干渉LV $level では「$next」と出す", async ({ level, next, total }) => {
    const { field, texts, write } = openPage();
    await field("経験値式").setValue();
    await write("作成時の経験値", "12300");
    await write("世界干渉LV", level);
    expect(texts("#growth .level .caption")).toEqual([next]);
    expect(texts("footer .exp")).toEqual([total]);
  });

  it.each([
    { title: "何も書いていない", write: [], asked: 0 },
    { title: "成長を選んだ", write: ["LV2の体力"], asked: 1 },
    { title: "タレントを書いた", write: ["名称"], asked: 1 },
    { title: "成長を選んでタレントを書いた", write: ["LV2の体力", "名称"], asked: 1 },
  ])("$title 行が消える時は $asked 回確かめる", async ({ write: names, asked }) => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { field, values, write } = openPage();
    await write("世界干渉LV", "2");
    if (names.includes("LV2の体力")) await field("LV2の体力").setValue(true);
    if (names.includes("名称")) await write("名称", "奥義", 6);
    await write("世界干渉LV", "1");
    const refused = [confirm.mock.calls.length, values("世界干渉LV")];
    await write("世界干渉LV", "1");
    expect([refused, values("世界干渉LV")]).toEqual([[asked, [asked ? "2" : "1"]], ["1"]]);
  });
});

describe("レベルアップの表", () => {
  it.each([
    { chosen: [], usable: abilityNames, hint: "あと2つ選択できます" },
    { chosen: ["敏捷"], usable: abilityNames, hint: "あと1つ選択できます" },
    { chosen: ["敏捷", "幸運"], usable: ["敏捷", "幸運"], hint: "" },
  ])("$chosen を選ぶと押せるのは $usable で知らせは「$hint」", async ({ chosen, usable, hint }) => {
    const { field, texts, write } = openPage();
    await write("世界干渉LV", "2");
    for (const name of chosen) await field(`LV2の${name}`).setValue(true);
    const enabled = abilityNames.filter((name) => !field(`LV2の${name}`).element.disabled);
    expect([enabled, texts("#growth tbody tr:first-child td.caption")]).toEqual([usable, [hint]]);
  });

  it("LV 1 の行は作成時で選んだ主能力値に「＋1」を出す", async () => {
    const { field, texts } = openPage();
    await field("知性の作成時").setValue();
    expect(texts("#growth tbody tr:last-child .calculated")).toEqual(["", "", "＋1", "", ""]);
  });
});
