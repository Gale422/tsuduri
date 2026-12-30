import { describe, expect, it, vi } from "vitest";
import { emptyAcquiredTitle, newSheet, readSheet } from "../../../src/kamigakari/sheet";
import { abilityNames, modifierNames } from "../../../src/kamigakari/terms";
import { typeText } from "../../typing";
import { openPage } from "./page";

type Page = ReturnType<typeof openPage>;

/** names の欄の値と、どれも書き換えられないか */
function stateOf({ field }: Page, names: readonly string[]) {
  const elements = names.map((name) => field(name).element);
  return {
    values: elements.map(({ value }) => value).join(" "),
    locked: elements.every(({ readOnly }) => readOnly),
    writable: elements.every(({ readOnly }) => !readOnly),
  };
}

const lockedWith = (values: string) => ({ values, locked: true, writable: false });
const writableWith = (values: string) => ({ values, locked: false, writable: true });

describe("種族", () => {
  const raceColumn = (page: Page) => stateOf(page, abilityNames.map((name) => `${name}の種族`));

  it.each([
    { name: "架空の種族", type: "戦士", values: "11 12 13 14 15" },
    { name: "架空の種族", type: "汎用", values: "21 22 23 24 25" },
    { name: "別の種族", type: "魔法", values: "61 62 63 64 65" },
  ])("「$name」の「$type」は種族の列に値が入って書き換えられない", async ({ name, type, values }) => {
    const page = openPage();
    await page.write("種族", name);
    await page.field(type).setValue();
    expect(raceColumn(page)).toEqual(lockedWith(values));
  });

  it.each([
    { name: "架空の種族", type: "魔法", values: "31 32 33 34 35" },
    { name: "別の種族", type: "戦士", values: "41 42 43 44 45" },
  ])("「$name」の「$type」に替えると値も替わる", async ({ name, type, values }) => {
    const page = openPage();
    await page.field("戦士").setValue();
    await page.write("種族", "架空の種族");
    await page.write("種族", name);
    await page.field(type).setValue();
    expect(raceColumn(page)).toEqual(lockedWith(values));
  });

  it.each([
    { name: "", type: "戦士" },
    { name: "候補にない種族", type: "戦士" },
    { name: "架空の種族", type: undefined },
  ])("「$name」の「$type」は種族の列を書ける", async ({ name, type }) => {
    const page = openPage();
    await page.write("種族", name);
    if (type) await page.field(type).setValue();
    await page.write("体力の種族", "9");
    expect(raceColumn(page)).toEqual(writableWith("9    "));
  });

  it("候補の種族から候補にない種族に替えると値を残して書けるようにする", async () => {
    const page = openPage();
    await page.write("種族", "架空の種族");
    await page.field("汎用").setValue();
    await page.write("種族", "候補にない種族");
    expect(raceColumn(page)).toEqual(writableWith("21 22 23 24 25"));
  });

  it("書いている途中の名前が候補と同じでも値を入れない", async () => {
    const page = openPage();
    await page.field("戦士").setValue();
    await page.write("体力の種族", "9");
    await typeText(page.field("種族"), "架空の種族");
    expect(raceColumn(page)).toEqual(writableWith("9    "));
  });
});

describe("称号", () => {
  const modifiers = (page: Page) => stateOf(page, modifierNames);

  it.each([
    { name: "架空の称号", values: "0 1 2 3 4 5 6 7 8" },
    { name: "別の称号", values: "10 11 12 13 14 15 16 17 18" },
  ])("メイン称号を「$name」に替えると戦闘修正が入って書き換えられない", async ({ name, values }) => {
    const page = openPage();
    await page.write("メイン称号", "架空の称号");
    await page.write("メイン称号", name);
    expect(modifiers(page)).toEqual(lockedWith(values));
  });

  it("メイン称号を候補にない称号に替えると値を残して書けるようにする", async () => {
    const page = openPage();
    await page.write("メイン称号", "架空の称号");
    await page.write("メイン称号", "候補にない称号");
    await page.write("命中", "9");
    expect(modifiers(page)).toEqual(writableWith("9 1 2 3 4 5 6 7 8"));
  });

  it("メイン称号のほかの称号は戦闘修正を変えない", async () => {
    const page = openPage();
    await page.press("称号を追加");
    await page.write("サブ称号", "別の称号");
    await page.write("3つ目の称号", "別の称号");
    expect(modifiers(page)).toEqual(writableWith("        "));
  });

  it("称号の枠を追加して削除できる", async () => {
    const { fields, press } = openPage();
    const names = ["メイン称号", "サブ称号", "3つ目の称号", "4つ目の称号"];
    await press("称号を追加");
    await press("称号を追加");
    const added = names.map((name) => fields(name).length);
    await press("称号を削除");
    const removed = names.map((name) => fields(name).length);
    expect([added, removed]).toEqual([
      [1, 1, 1, 1],
      [1, 1, 1, 0],
    ]);
  });

  it("称号の枠は 10 個まで追加できて、1 つ削除するとまた追加できる", async () => {
    const { fields, press } = openPage();
    const counts = () => ["10つ目の称号", "称号を追加"].map((name) => fields(name).length);
    for (let count = 2; count < 10; count += 1) await press("称号を追加");
    const full = counts();
    await press("称号を削除");
    expect([full, counts()]).toEqual([
      [1, 0],
      [0, 1],
    ]);
  });

  it("称号が 10 個を超えるデータは先頭から 10 個を読む", () => {
    const acquiredTitles = Array.from({ length: 9 }, emptyAcquiredTitle);
    const { fields } = openPage({ content: readSheet({ ...newSheet(), acquiredTitles }) });
    const names = ["10つ目の称号", "11つ目の称号"];
    expect(names.map((name) => fields(name).length)).toEqual([1, 0]);
  });

  it.each([
    { name: "3つ目の称号", text: "候補にない称号" },
    { name: "3つ目の称号のタイプ", text: "A" },
    { name: "3つ目の称号を取得した世界干渉LV", text: "5" },
  ])("「$name」に値がある枠は確かめてから削除する", async ({ name, text }) => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { fields, press, write } = openPage();
    await press("称号を追加");
    await write(name, text);
    await press("称号を削除");
    const refused = fields(name).length;
    await press("称号を削除");
    expect([refused, fields(name).length]).toEqual([1, 0]);
    expect(confirm).toHaveBeenCalledWith("項目に値が入っています。本当に削除しますか？");
  });

  it.each([
    { titles: [["甲", "A"], ["甲", "A"], ["乙", "A"]], wrong: "true true false" },
    { titles: [["甲", "A"], ["乙", "A"], ["甲", "A"]], wrong: "true false true" },
    { titles: [["甲", "B"], ["甲", "B"], ["甲", "B"]], wrong: "true true true" },
    { titles: [["甲", "A"], ["甲", "B"], ["乙", "A"]], wrong: "false false false" },
    { titles: [["甲", ""], ["甲", ""], ["", ""]], wrong: "false false false" },
    { titles: [["", "A"], ["", "A"], ["", ""]], wrong: "false false false" },
  ])("$titles でタイプを誤りの色にするかは順に $wrong", async ({ titles, wrong }) => {
    const { field, press, write } = openPage();
    const labels = ["メイン称号", "サブ称号", "3つ目の称号"];
    await press("称号を追加");
    for (const [index, label] of labels.entries()) {
      const [name, type] = titles[index]!;
      await write(label, name!);
      await write(`${label}のタイプ`, type!);
    }
    const states = labels.map((label) => field(`${label}のタイプ`).attributes("aria-invalid"));
    expect(states.join(" ")).toBe(wrong);
  });
});
