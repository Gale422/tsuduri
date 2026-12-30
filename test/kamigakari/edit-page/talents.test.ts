import { describe, expect, it, vi } from "vitest";
import { drag, drop, grab, moveOver } from "../../dragging";
import { openPage } from "./page";

/** 名称の欄に names を 1 文字ずつ書いた画面を開く */
async function openWith(names: string, level = "1") {
  const page = openPage();
  await page.write("世界干渉LV", level);
  for (const [index, name] of [...names].entries()) await page.write("名称", name, index);
  const namesIn = (selector: string) =>
    page.page
      .findAll<HTMLInputElement>(`#talents ${selector} [aria-label="名称"]`)
      .map(({ element }) => element.value || "空")
      .join("");
  /** 潜在特性の行と候補を除いた、index の枠 */
  const frame = (index: number) =>
    page.page.findAll("#talents .talent-place:not(.潜在, .候補)")[index]!;
  /** 開いた候補の表の、index の候補 */
  const candidate = (index: number) => page.page.findAll("#talents .候補")[index]!;
  /** 閉じた候補の表の、index の候補 */
  const chip = (index: number) => page.page.findAll("#talents .candidate-name")[index]!;
  const handleOf = (row: ReturnType<typeof frame>) => row.get<HTMLElement>("[data-handle]");
  return {
    ...page,
    /** 枠のタレントの名称 */
    names: () => namesIn(".talent-place:not(.候補)"),
    /** 候補の名称。閉じている間は、並べた名称 */
    candidateNames: () => namesIn(".候補") || page.texts("#talents .candidate-name").join(""),
    /** 候補の表の題。枠のタレントを候補の最後に出せる場所で、押すと表が開くか閉じる */
    title: page.page.get("#talents .candidates [aria-expanded]"),
    frame,
    candidate,
    chip,
    handleOf,
  };
}

it("いちばん上に、欄のない潜在特性の行を出す", async () => {
  const { page, press, texts } = openPage();
  expect(texts("#talents .潜在")).toEqual([
    "潜在作成時名称結タイミング開始距離戦闘地帯対象範囲コストなし制限1戦闘中1回効果架空の効果参照架空p1",
    "潜在作成時名称燃タイミング特殊距離使用者対象使用者コスト偶制限―効果別の効果参照架空p2",
  ]);
  expect(page.find("#talents .潜在").element).toBe(page.find("#talents .talent-place").element);
  expect(page.find("#talents .潜在 :is(input, select, textarea, button)").exists()).toBe(false);
  await press("効果を非表示");
  const hidden = page.findAll("#talents .潜在 .labeled").filter((field) => !field.isVisible());
  expect(hidden.map((field) => field.get(".caption").text())).toEqual(["効果", "参照", "効果", "参照"]);
});

describe("タレントの枠", () => {
  it("名称の左に、枠の種類の記号と取得した世界干渉LV を出す", async () => {
    const { texts, write } = openPage();
    await write("世界干渉LV", "10");
    expect(texts("#talents .mark")).toEqual([
      "潜在作成時",
      "潜在作成時",
      "▲作成時",
      "▲作成時",
      "※作成時",
      "※作成時",
      "1作成時",
      "1作成時",
      "2LV2",
      "3LV3",
      "4LV4",
      "5LV5",
      "▲LV5",
      "6LV6",
      "7LV7",
      "8LV8",
      "9LV9",
      "10LV10",
      "▲LV10",
      "※LV10",
    ]);
  });
});

describe("「増」のチェック", () => {
  it("すぐ下に「┗」の行を足して外すと足した行を全部消す", async () => {
    const { field, texts } = openPage();
    const marks = () => texts("#talents .mark").slice(2, 6).join(" ");
    const states = [marks()];
    await field("増", 0).setValue(true);
    states.push(marks());
    await field("増", 1).setValue(true);
    states.push(marks());
    await field("増", 0).setValue(false);
    states.push(marks());
    expect(states).toEqual([
      "▲作成時 ▲作成時 ※作成時 ※作成時",
      "▲作成時 ┗ ▲作成時 ※作成時",
      "▲作成時 ┗ ┗ ▲作成時",
      "▲作成時 ▲作成時 ※作成時 ※作成時",
    ]);
  });

  it("値の入った行は確かめてから消す", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { field, names } = await openWith("一");
    await field("増").setValue(true);
    await field("名称", 1).setValue("子");
    await field("増").setValue(false);
    const refused = [names(), field("増").element.checked];
    await field("増").setValue(false);
    expect([refused, names(), confirm.mock.calls.length]).toEqual([
      ["一子空空空空空", true],
      "一空空空空空",
      2,
    ]);
  });

  it("注記を出す", () => {
    expect(openPage().texts("#talents .note")).toEqual([
      "『増』にチェックを入れると下に欄が一つ追加されます",
    ]);
  });
});

describe("タレントの並べ替え", () => {
  it.each([
    { key: "ArrowUp", from: 6, result: "一二三四五七六" },
    { key: "ArrowDown", from: 0, result: "二一三四五六七" },
    { key: "ArrowUp", from: 4, result: "一二三四五六七" },
  ])("$from 番目のドラッグハンドルで $key を押すと $result", async ({ key, from, result }) => {
    const { frame, handleOf, names } = await openWith("一二三四五六七", "2");
    await handleOf(frame(from)).trigger("keydown", { key });
    expect(names()).toBe(result);
  });

  it("ドラッグで違う種類の枠と入れ替えられる", async () => {
    const { frame, handleOf, names } = await openWith("一二三四五六");
    await drag(handleOf(frame(0)), frame(5));
    expect(names()).toBe("六二三四五一");
  });

  it.each(["閉じた", "開いた"])("枠のタレントを、%s候補の表に出して枠へ戻せる", async (state) => {
    const page = await openWith("一二三四五六");
    const { candidate, candidateNames, chip, frame, handleOf, names, title } = page;
    const states: unknown[] = [];
    const record = () => states.push([names(), candidateNames()]);
    if (state === "開いた") await title.trigger("click");
    const placed = state === "開いた" ? candidate : chip;
    record();
    for (const index of [0, 5]) await drag(handleOf(frame(index)), title);
    record();
    await drag(handleOf(frame(2)), placed(0));
    record();
    await drag(handleOf(placed(1)), frame(0));
    record();
    expect(states).toEqual([
      ["一二三四五六", ""],
      ["空二三四五空", "一六"],
      ["空二一四五空", "三六"],
      ["六二一四五空", "三"],
    ]);
  });

  it("枠のタレントを動かしている間だけ、候補の最後に置けることを知らせる", async () => {
    const { chip, frame, handleOf, page, title } = await openWith("一二三四五六");
    await drag(handleOf(frame(0)), title);
    const states: unknown[] = [];
    const record = () => states.push(page.get("#talents .hint").isVisible());
    for (const row of [frame(1), chip(0)]) {
      const handle = handleOf(row);
      record();
      await grab(handle);
      record();
      const lost = new PointerEvent("lostpointercapture", { pointerId: 1, bubbles: true });
      handle.element.dispatchEvent(lost);
      await page.vm.$nextTick();
    }
    record();
    expect(states).toEqual([false, true, false, false, false]);
  });

  it("候補を動かしている間に候補のない所を通っても、最後に通った候補の所へ動く", async () => {
    const { candidateNames, chip, frame, handleOf, title } = await openWith("一二三四五六");
    for (const index of [0, 1, 2]) await drag(handleOf(frame(index)), title);
    const handle = handleOf(chip(2));
    await grab(handle);
    for (const place of [chip(0), title]) await moveOver(handle, place);
    await drop(handle);
    expect(candidateNames()).toBe("三一二");
  });

  it("候補をつかんだ後に枠の数が変わっても、つかんだ候補を動かす", async () => {
    const { candidateNames, chip, frame, handleOf, names, title, write } = await openWith("一二三四五六");
    for (const index of [0, 1]) await drag(handleOf(frame(index)), title);
    const handle = handleOf(chip(0));
    await grab(handle);
    await write("世界干渉LV", "3");
    await moveOver(handle, frame(2));
    await drop(handle);
    expect([names(), candidateNames()]).toEqual(["空空一四五六空空", "三二"]);
  });

  it.each([
    { state: "開いた", key: "ArrowDown", from: 0, result: "二一三", focused: 1 },
    { state: "開いた", key: "ArrowUp", from: 0, result: "一二三", focused: 0 },
    { state: "閉じた", key: "ArrowUp", from: 2, result: "一三二", focused: 1 },
    { state: "閉じた", key: "ArrowDown", from: 2, result: "一二三", focused: 2 },
  ])(
    "$state 候補の表の $from 番目のドラッグハンドルで $key を押すと候補は $result になって、ハンドルを選んだままにする",
    async ({ state, key, from, result, focused }) => {
      const page = await openWith("一二三四五六");
      for (const index of [0, 1, 2]) await drag(page.handleOf(page.frame(index)), page.title);
      if (state === "開いた") await page.title.trigger("click");
      const handle = (index: number) =>
        page.handleOf(state === "開いた" ? page.candidate(index) : page.chip(index));
      handle(from).element.focus();
      await handle(from).trigger("keydown", { key });
      await vi.waitFor(() => expect(document.activeElement).toBe(handle(focused).element));
      expect([page.names(), page.candidateNames()]).toEqual(["空空空四五六", result]);
    },
  );

  it("印から参照までの全部の欄がタレントと一緒に動いて、枠の記号と取得した世界干渉LV は動かない", async () => {
    const page = await openWith("一二三四五六");
    const { candidate, frame, handleOf, title } = page;
    await title.trigger("click");
    const [from, to] = [frame(0), frame(4)];
    const written = { タイミング: "開始", 距離: "使用者", 対象: "1体", コスト: "偶", 制限: "1ターン中1回", 取得元: "共通", 効果: "効果の文", 参照: "p1" };
    await page.choose("印", "◎");
    for (const [name, text] of Object.entries(written)) await page.write(name, text);
    const valuesOf = (row: typeof from) =>
      row.findAll<HTMLInputElement>("input, select, textarea").map(({ element }) => element.value);
    const marksOf = () => [from, to].map((row) => row.get(".mark").text());
    const [talents, marks] = [[from, to].map(valuesOf), marksOf()];
    expect(talents[0]).toEqual(expect.arrayContaining(["◎", "一", ...Object.values(written)]));
    await drag(handleOf(from), title);
    expect([valuesOf(candidate(0)), candidate(0).get(".mark").text()]).toEqual([talents[0], "候補"]);
    await drag(handleOf(to), from);
    await drag(handleOf(candidate(0)), to);
    expect([to, from].map(valuesOf)).toEqual(talents);
    expect(marksOf()).toEqual(marks);
  });
});

describe("タレントの候補", () => {
  it("候補の表を、画面の下の端に残すものとして出す", () => {
    expect(openPage().page.find("#talents .candidates[data-docked]").exists()).toBe(true);
  });

  it("画面を開いた時は閉じていて、題を押すと開け閉めできる", async () => {
    const { candidateNames, chip, frame, handleOf, page, texts, title } = await openWith("一二三四五六");
    const states: unknown[] = [];
    const record = () =>
      states.push([
        title.attributes("aria-expanded"),
        texts("#talents .candidate-name"),
        page.findAll("#talents .候補").length,
      ]);
    for (const index of [0, 1]) await drag(handleOf(frame(index)), title);
    record();
    await title.trigger("click");
    record();
    const opened = candidateNames();
    await title.trigger("click");
    record();
    expect([states, opened, handleOf(chip(0)).attributes("title")]).toEqual([
      [
        ["false", ["一", "二"], 0],
        ["true", [], 2],
        ["false", ["一", "二"], 0],
      ],
      "一二",
      "一",
    ]);
  });

  it("閉じている時に候補を追加すると、開いて、足した候補の名称の欄を選ぶ", async () => {
    const { candidate, frame, handleOf, press, texts, title } = await openWith("一");
    await drag(handleOf(frame(0)), title);
    await press("候補を追加");
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(candidate(1).get('[aria-label="名称"]').element),
    );
    expect([title.attributes("aria-expanded"), texts("#talents .候補 .mark")]).toEqual([
      "true",
      ["候補", "候補"],
    ]);
  });

  it("新しいシートは 0 行で、いくつでも足せて消せて、値の入った行は確かめてから消す", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { candidateNames, press, write } = await openWith("");
    const states = [candidateNames()];
    for (let count = 0; count < 3; count++) await press("候補を追加");
    await write("名称", "甲", 6);
    await write("名称", "乙", 7);
    states.push(candidateNames());
    for (const index of [2, 0, 0]) {
      await press("候補を削除", index);
      states.push(candidateNames());
    }
    expect([states, confirm.mock.calls.length]).toEqual([["", "甲乙空", "甲乙", "甲乙", "乙"], 2]);
  });

  it("名称の左は「候補」で、「増」で行を足せて、何も書いていなければ確かめずに消せる", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const { field, press, texts } = openPage();
    await press("候補を追加");
    await field("増", 6).setValue(true);
    const marks = texts("#talents .候補 .mark");
    await press("候補を削除");
    expect([marks, texts("#talents .候補"), confirm.mock.calls.length]).toEqual([["候補", "┗"], [], 0]);
  });

  it("取得元はシートの全部の称号と「高位」も選べて、「高位」は誤りの色にならない", async () => {
    const { candidates, field, press, write } = openPage();
    await write("メイン称号", "甲");
    await press("称号を追加");
    await write("3つ目の称号", "丙");
    await press("候補を追加");
    expect(await candidates("取得元", 6)).toEqual(["種族", "共通種族", "甲", "丙", "共通", "高位"]);
    await write("取得元", "高位", 6);
    expect(field("取得元", 6).attributes("aria-invalid")).toBe("false");
  });
});

it("タイミングを「常時」にすると、空の距離と空の対象に「使用者」が入って、後から書き換えられる", async () => {
  const { page, field, values, write } = openPage();
  const states: unknown[] = [];
  const record = () => states.push([values("距離").slice(0, 2), values("対象").slice(0, 2)]);
  await write("対象", "1体", 1);
  await write("タイミング", "常時");
  record();
  await field("タイミング", 1).trigger("click");
  await page.findAll('[role="option"]').find((option) => option.text() === "常時")!.trigger("click");
  record();
  await write("距離", "3マス");
  await write("対象", "");
  record();
  expect(states).toEqual([
    [["使用者", ""], ["使用者", "1体"]],
    [["使用者", "使用者"], ["使用者", "1体"]],
    [["3マス", "使用者"], ["", "1体"]],
  ]);
});

describe("取得元", () => {
  it("候補にシートの称号を名前とタイプで出す", async () => {
    const { candidates, write } = openPage();
    await write("メイン称号", "甲");
    await write("メイン称号のタイプ", "A");
    await write("サブ称号", "乙");
    expect(await candidates("取得元")).toEqual(["種族", "共通種族", "甲A", "乙", "共通"]);
  });

  it("高位タレントを置けない枠の「高位」を誤りの色にする", async () => {
    const { field, write } = openPage();
    await write("世界干渉LV", "5");
    const wrong = [];
    for (const index of [8, 9]) {
      await write("取得元", "高位", index);
      wrong.push(field("取得元", index).attributes("aria-invalid"));
    }
    expect(wrong).toEqual(["true", "false"]);
  });

  it("取得元と効果と参照を隠しても誤りの色の取得元は出す", async () => {
    const { fields, press, write } = openPage();
    const shown = () =>
      ["取得元", "効果", "参照"].map((name) => fields(name).filter((f) => f.isVisible()).length);
    await write("取得元", "高位", 3);
    await press("候補を追加");
    const states = [shown()];
    await press("効果を非表示");
    states.push(shown());
    await press("効果を表示");
    states.push(shown());
    expect(states).toEqual([
      [7, 7, 7],
      [1, 0, 0],
      [7, 7, 7],
    ]);
  });
});

describe("コスト", () => {
  it.each([
    { before: "", buttons: ["偶"], after: "偶" },
    { before: "", buttons: ["1", "6", "奇", "ゾロ目", "連番"], after: "1・6・奇・ゾロ目・連番" },
    { before: "なし", buttons: ["5"], after: "5" },
    { before: "偶・奇", buttons: ["なし"], after: "なし" },
    { before: "偶・奇", buttons: ["1つ削除"], after: "偶" },
    { before: "偶", buttons: ["1つ削除"], after: "" },
  ])("「$before」で $buttons を押すと「$after」", async ({ before, buttons, after }) => {
    const { field, press, values, write } = openPage();
    await write("コスト", before);
    await field("コスト").trigger("focus");
    for (const button of buttons) await press(button);
    expect(values("コスト")[0]).toBe(after);
  });

  it.each(["変更後のコスト", "代替コスト"])("「%s」も出目のボタンで書ける", async (name) => {
    const { field, page, press, values } = openPage();
    await page.findAll(".costs b").find((button) => button.text() === name)!.trigger("click");
    await field(name).trigger("focus");
    for (const button of ["1", "奇"]) await press(button);
    expect(values(name)).toEqual(["1・奇"]);
  });

  it.each(["keydown.esc", "blur"])("出目のボタンは %s で閉じる", async (event) => {
    const { field, page } = openPage();
    await field("コスト").trigger("focus");
    expect(page.find(".symbols").exists()).toBe(true);
    await field("コスト").trigger(event);
    expect(page.find(".symbols").exists()).toBe(false);
  });

  it.each([
    { name: "変更後のコスト", first: "", text: "なし" },
    { name: "代替コスト", first: "", text: "奇" },
    { name: "消費済みの個数", first: "1", text: "2" },
  ])("「$name」をいくつでも足せて消せる", async ({ name, first, text }) => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const { page, press, values, write } = openPage();
    const add = page.findAll(".costs b").find((button) => button.text() === name)!;
    await add.trigger("click");
    await add.trigger("click");
    await write(name, text, 1);
    const added = values(name);
    await press(`${name}を削除`);
    const asked = confirm.mock.calls.length;
    await press(`${name}を削除`);
    expect([added, asked, confirm.mock.calls.length, values(name)]).toEqual([
      [first, text],
      0,
      1,
      [],
    ]);
  });
});
