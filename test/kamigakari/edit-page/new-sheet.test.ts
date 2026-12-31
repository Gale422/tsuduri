import { describe, expect, it, vi } from "vitest";
import { openPage } from "./page";

const sections = [
  "作成レギュレーション",
  "キャラクター名・プレイヤー名",
  "キャラクター画像",
  "種族",
  "称号",
  "能力値",
  "レベルアップ",
  "潜在特性・タレント",
  "装備品",
  "所持金",
  "所持品",
  "収支履歴",
  "プロフィール",
  "ライフパス",
  "感情",
  "コネクション",
  "容姿・経歴・その他メモ",
  "履歴（自由記入）",
  "セッション履歴",
];

it("どれも折り畳めるセクションを、決まった順に並べて目次に載せる", () => {
  const { texts } = openPage();
  const headings = texts('[role="tabpanel"][aria-label="キャラクターデータ"] h2 [aria-expanded]');
  expect([headings, texts("nav a")]).toEqual([sections, sections]);
});

it.each([
  { row: "コネクション", field: "コネクションの名前" },
  { row: "セッション", field: "セッションのタイトル" },
])("$rowの行を足せて消せる", async ({ row, field }) => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  const { press, values, write } = openPage();
  const blanks = values(field);
  await write(field, "一");
  await press(`${row}を追加`);
  const added = values(field);
  await press(`${row}を削除`);
  expect([added, values(field)]).toEqual([["一", ...blanks.slice(1), ""], blanks]);
});

it.each([
  { name: "作成時の世界干渉LV", values: ["1"] },
  { name: "作成時の経験値", values: [] },
  { name: "作成時の所持金", values: ["5,000"] },
  { name: "種別", values: ["人型"] },
  { name: "メイン称号", values: [""] },
  { name: "サブ称号", values: [""] },
  { name: "3つ目の称号", values: [] },
  { name: "霊力の上限", values: ["4"] },
  { name: "世界干渉LV", values: ["1"] },
  { name: "印", values: Array(6).fill("無印") },
  { name: "コスト", values: Array(6).fill("") },
  { name: "変更後のコスト", values: [] },
  { name: "代替コスト", values: [] },
  { name: "消費済みの個数", values: [] },
  { name: "武器・盾の種別", values: ["肉弾武器", "盾"] },
  { name: "武器・盾の用法", values: ["片手", "片手"] },
  { name: "鎧の名称", values: [""] },
  { name: "装飾の名称", values: ["", ""] },
  { name: "追加効果の名称", values: ["", ""] },
  { name: "追加効果の制限", values: ["", ""] },
  { name: "修正する値", values: ["", ""] },
  { name: "所持金", values: ["5,000"] },
  { name: "所持品の名称", values: [] },
  { name: "感情7の感情", values: [""] },
  { name: "感情8の感情", values: [] },
  { name: "コネクションの名前", values: [""] },
])("「$name」の初めの値は $values", ({ name, values }) => {
  expect(openPage().values(name)).toEqual(values);
});

it("経験値式を選んだ時の経験値の初めの値は 0", async () => {
  const { field, values } = openPage();
  await field("経験値式").setValue();
  expect([values("作成時の経験値"), values("作成時の世界干渉LV")]).toEqual([["0"], []]);
});

it.each([
  { name: "レベル式", checked: [true] },
  { name: "経験値式", checked: [false] },
  { name: "装備", checked: Array(5).fill(true) },
  { name: "自動計算", checked: [true] },
  { name: "増", checked: Array(6).fill(false) },
  { name: "生命力のLVの倍率を変更", checked: [false] },
  { name: "武器を2つ以上装備できるタレント（《両手利き》など）を取得済み", checked: [false] },
])("「$name」の初めのチェックは $checked", ({ name, checked }) => {
  expect(openPage().fields(name).map(({ element }) => element.checked)).toEqual(checked);
});

it("文字の欄に書ける", async () => {
  const { press, values, write } = openPage();
  await press("所持品を追加");
  const names = [
    "キャラクター名",
    "ふりがな",
    "二つ名",
    "作成レギュレーションの備考",
    "種族特典",
    "表の職業",
    "組織",
    "年齢",
    "身長",
    "体重",
    ...["経緯", "霊紋の位置", "霊紋の形状", "目的"].flatMap((row) => [`${row}の名称`, `${row}の説明`]),
    "名称",
    "効果",
    "参照",
    "追加効果の名称",
    "追加効果の効果",
    "所持品の名称",
    "所持品の効果",
    "収支履歴",
    "感情1の相手",
    "感情1の感情",
    "コネクションの名前",
    "コネクションの関係",
    "コネクションの備考",
    "容姿・経歴・その他メモ",
    "履歴（自由記入）",
    "セッションの日付",
    "セッションのタイトル",
    "GM",
    "参加者",
    "セッションの備考",
    "タグ",
  ];
  for (const name of names) await write(name, `${name}の文字`);
  expect(names.map((name) => values(name)[0])).toEqual(names.map((name) => `${name}の文字`));
});

it("整数を 3 桁ごとに区切る欄には、「,」があってもなくても書ける", async () => {
  const { field, press, values, write } = openPage();
  await field("経験値式").setValue();
  await field("自動計算").setValue(false);
  await press("所持品を追加");
  await write("所持品の名称", "品");
  await press("所持品を売却");
  const names = [
    "作成時の経験値",
    "作成時の所持金",
    "所持金",
    "武器・盾の価格",
    "鎧の価格",
    "装飾の価格",
    "追加効果の価格",
    "所持品の価格",
    "品の 1 個の売値",
    "セッションの経験値",
    "セッションの G",
  ];
  for (const text of ["12345", "12,345"]) {
    for (const name of names) await write(name, text);
    expect(names.map((name) => values(name)[0])).toEqual(names.map(() => "12,345"));
    for (const name of names) await write(name, "0");
  }
});

it("入りきらない文を折り返す欄は、ライフパスの説明、タレントと追加効果と所持品の効果、装備品とセッション履歴の備考", async () => {
  const { page, press } = openPage();
  await press("所持品を追加");
  const multiline = ["収支履歴", "容姿・経歴・その他メモ", "履歴（自由記入）"];
  const names = page
    .findAll('[role="tabpanel"][aria-label="キャラクターデータ"] textarea')
    .map((each) => each.attributes("aria-label")!)
    .filter((name) => !multiline.includes(name));
  expect(new Set(names)).toEqual(
    new Set([
      ...["経緯", "霊紋の位置", "霊紋の形状", "目的"].map((name) => `${name}の説明`),
      "効果",
      "追加効果の効果",
      "所持品の効果",
      "武器・盾の備考",
      "鎧の備考",
      "装飾の備考",
      "セッションの備考",
    ]),
  );
});

it.each([
  { name: "種族", candidates: ["架空の種族", "別の種族"] },
  {
    name: "種別",
    candidates: ["人型", "魔獣", "怪蟲", "植物", "機械", "不死", "幻獣", "混沌"],
  },
  { name: "性別", candidates: ["男", "女", "その他", "なし", "不明", "不詳"] },
  { name: "メイン称号", candidates: ["架空の称号", "別の称号"] },
  { name: "サブ称号", candidates: ["架空の称号", "別の称号"] },
  { name: "3つ目の称号", candidates: ["架空の称号", "別の称号"] },
  { name: "3つ目の称号を取得した世界干渉LV", candidates: ["5", "10", "15", "20"] },
  {
    name: "タイミング",
    candidates: [
      "開始",
      "準備",
      "攻撃",
      "防御",
      "終了",
      "特殊",
      "常時",
      "開始／特殊",
      "開始／終了",
      "準備／特殊",
      "準備／攻撃",
      "攻撃／特殊",
    ],
  },
  {
    name: "距離",
    candidates: [
      "使用者",
      "近接状態",
      "3マス",
      "4マス",
      "5マス",
      "6マス",
      "7マス",
      "8マス",
      "10マス",
      "17マス",
      "移動2マス",
      "移動3マス",
      "移動4マス",
      "移動5マス",
      "移動7マス",
      "戦闘地帯",
      "アイテム",
      "その他",
    ],
  },
  {
    name: "対象",
    candidates: [
      "使用者",
      "1体",
      "2体",
      "範囲",
      "戦闘地帯",
      "1体（1マス）",
      "2体（2マス）",
      "アイテム",
      "その他",
    ],
  },
  { name: "制限", candidates: ["―", "ターン中", "戦闘中", "シーン中", "セッション中"] },
  { name: "追加効果の制限", candidates: ["―", "ターン中", "戦闘中", "シーン中", "セッション中"] },
  { name: "武器の形状", candidates: ["剣", "槍", "斧", "鎚"] },
  { name: "装飾の部位", candidates: ["頭", "手", "足", "腰", "背中"] },
  { name: "所持品の種別", candidates: ["常備", "消耗", "素材", "武器", "防具", "装飾"] },
])("「$name」は候補から選べて自由にも書ける", async ({ name, candidates }) => {
  const page = openPage();
  await page.press("称号を追加");
  await page.press("所持品を追加");
  expect(await page.candidates(name)).toEqual(candidates);
  await page.write(name, "候補にない文字");
  expect(page.values(name)[0]).toBe("候補にない文字");
});

it.each([
  { name: "制限", period: "ターン中" },
  { name: "制限", period: "戦闘中" },
  { name: "制限", period: "シーン中" },
  { name: "制限", period: "セッション中" },
  { name: "追加効果の制限", period: "ターン中" },
])("「$name」の「$period」のサブメニューから 1 回から 9 回までを選べる", async ({ name, period }) => {
  const page = openPage();
  const counts = Array.from({ length: 9 }, (_, index) => `${index + 1}回`);
  const choices = await page.choices(name, period);
  expect(choices.map((choice) => choice.text())).toEqual(counts);
  const chosen = [];
  for (const [index] of counts.entries()) {
    await (await page.choices(name, period))[index]!.trigger("click");
    chosen.push(page.values(name)[0]);
  }
  expect(chosen).toEqual(counts.map((count) => `1${period}${count}`));
});

it.each([
  { name: "メイン称号のタイプ", choices: ["", "A", "B"] },
  { name: "サブ称号のタイプ", choices: ["", "A", "B"] },
  { name: "印", choices: ["無印", "●", "◎", "※"] },
  { name: "武器・盾の種別", choices: ["肉弾武器", "射撃武器", "魔法武器", "盾"] },
  { name: "武器・盾の用法", choices: ["片手", "両片手", "両手"] },
  {
    name: "修正する値",
    choices: [
      "修正なし",
      "命中",
      "回避",
      "発動",
      "抵抗",
      "看破",
      "物D",
      "魔D",
      "行動値",
      "生命力",
      "装甲",
      "結界",
      "体力判定",
      "敏捷判定",
      "知性判定",
      "精神判定",
      "幸運判定",
      "簡易移動",
      "戦闘移動",
      "全力移動",
      "物理攻撃の距離",
      "物理攻撃の対象",
      "物理ランク",
      "魔法攻撃の距離",
      "魔法攻撃の対象",
      "魔法ランク",
    ],
  },
])("「$name」の選択肢は $choices", ({ name, choices }) => {
  const options = openPage().field(name).findAll("option");
  expect(options.map((option) => option.text())).toEqual(choices);
});
