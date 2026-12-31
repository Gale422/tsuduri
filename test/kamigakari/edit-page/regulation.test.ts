import { describe, expect, it, vi } from "vitest";
import { openPage } from "./page";

it.each([
  { title: "新しいシート", opening: undefined, open: true },
  { title: "保存したシート", opening: {}, open: false },
])("$title の入力画面を開いた時に作成レギュレーションを開いて出すかは $open", ({ opening, open }) => {
  expect(openPage(opening).page.get("#regulation .content").isVisible()).toBe(open);
});

/** 作成レギュレーションで決まる値 */
const stateOf = ({ texts, values }: ReturnType<typeof openPage>) => ({
  creation: values("作成時の世界干渉LV"),
  level: values("世界干渉LV"),
  gold: values("作成時の所持金"),
  history: texts("#sessions .fixed")[0],
  footer: texts("footer .exp")[0],
});

describe("レベル式", () => {
  it("作成時の世界干渉LV まで、経験値を消費せずに上げて、その LV の所持金にする", async () => {
    const page = openPage();
    await page.write("作成時の世界干渉LV", "14");
    expect(stateOf(page)).toEqual({
      creation: ["14"],
      level: ["14"],
      gold: ["24,500"],
      history: "キャラクター作成（LV14）経験値0G24,500",
      footer: "経験値[総計]0−世界干渉LV0＝残り0",
    });
    expect(page.fields("LV14の体力")).toHaveLength(1);
  });

  it("作成後に上げた分だけ、経験値を消費する", async () => {
    const page = openPage();
    await page.write("作成時の世界干渉LV", "14");
    await page.write("セッションの経験値", "1000");
    await page.press("世界干渉LV を 1 上げる");
    expect(page.texts("footer .exp")).toEqual(["経験値[総計]1,000−世界干渉LV900＝残り100"]);
  });

  it.each([
    { title: "上げていない時に下げると一緒に下がる", raised: "14", creation: "12", level: "12" },
    { title: "上げた後に下げても変わらない", raised: "16", creation: "12", level: "16" },
    { title: "上げた後に、それより低い LV に上げても変わらない", raised: "16", creation: "15", level: "16" },
    { title: "上げた後に、それより高い LV に上げると同じ値になる", raised: "16", creation: "18", level: "18" },
    { title: "下げた後に、それより高い LV に下げると同じ値になる", raised: "10", creation: "12", level: "12" },
    { title: "下げた後に、それより低い LV に下げても同じ値になる", raised: "10", creation: "8", level: "8" },
  ])("作成時の世界干渉LV を変えた時の世界干渉LV：$title", async ({ raised, creation, level }) => {
    const { values, write } = openPage();
    await write("作成時の世界干渉LV", "14");
    await write("世界干渉LV", raised);
    await write("作成時の世界干渉LV", creation);
    expect([values("作成時の世界干渉LV"), values("世界干渉LV")]).toEqual([[creation], [level]]);
  });

  it("所持金は、入れた後に書き換えられる", async () => {
    const { values, write } = openPage();
    await write("作成時の世界干渉LV", "2");
    await write("作成時の所持金", "3000");
    expect(values("所持金")).toEqual(["3,000"]);
  });

  it.each([
    { answer: false, expected: { creation: ["3"], level: ["3"], gold: ["8,000"] } },
    { answer: true, expected: { creation: ["2"], level: ["2"], gold: ["6,500"] } },
  ])("値の入った行が消える時は確かめて、答えが $answer なら $expected", async ({ answer, expected }) => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(answer);
    const page = openPage();
    await page.write("作成時の世界干渉LV", "3");
    await page.field("LV3の体力").setValue(true);
    await page.write("作成時の世界干渉LV", "2");
    expect(confirm).toHaveBeenCalledOnce();
    expect(stateOf(page)).toMatchObject(expected);
  });

  it.each([
    { text: "0", refusal: "世界干渉LVを0以下にはできません" },
    { text: "", refusal: "世界干渉LVを0以下にはできません" },
    { text: "21", refusal: "世界干渉LVを21以上にはできません" },
  ])("「$text」にすると 1 回だけ断って、何も変えない", async ({ text, refusal }) => {
    const alert = vi.spyOn(window, "alert").mockReturnValue();
    const page = openPage();
    await page.write("作成時の世界干渉LV", "2");
    await page.write("世界干渉LV", "3");
    const before = stateOf(page);
    await page.write("作成時の世界干渉LV", text);
    expect([alert.mock.calls, stateOf(page)]).toEqual([[[refusal]], before]);
  });
});

describe("作成方法", () => {
  it("替えると出なくなった欄の値を計算に使わず、戻すとその値も戻る", async () => {
    const page = openPage();
    const states: unknown[] = [];
    const record = () => states.push([stateOf(page).footer, stateOf(page).history]);
    await page.write("作成時の世界干渉LV", "3");
    await page.field("経験値式").setValue();
    await page.write("作成時の経験値", "300");
    record();
    await page.field("レベル式").setValue();
    record();
    await page.field("経験値式").setValue();
    record();
    const byExp = ["経験値[総計]300−世界干渉LV250＝残り50", "キャラクター作成経験値300G8,000"];
    const byLevel = ["経験値[総計]0−世界干渉LV0＝残り0", "キャラクター作成（LV3）経験値0G8,000"];
    expect(states).toEqual([byExp, byLevel, byExp]);
  });

  it("レベル式を選ぶと、世界干渉LV を作成時の世界干渉LV まで上げる", async () => {
    const { field, values, write } = openPage();
    await write("作成時の世界干渉LV", "5");
    await field("経験値式").setValue();
    await write("世界干渉LV", "2");
    await field("レベル式").setValue();
    expect(values("世界干渉LV")).toEqual(["5"]);
  });
});
