import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { accepts } from "../../src/common/reader";
import {
  changeLevel,
  emptyAcquiredTitle,
  emptyBelonging,
  emptyBonus,
  emptyHandItem,
  emptyItemEffect,
  emptySession,
  emptyTalent,
  newSheet,
  readSheet,
  sheetForOthers,
} from "../../src/kamigakari/sheet";
import type { SheetContent } from "../../src/kamigakari/sheet";
import ViewPage from "../../src/kamigakari/ViewPage.vue";
import type { ViewOpening } from "../../src/sheet/api";
import { isFullyHidden } from "../../src/sheet/visibility";
import { headerItems, textsIn, withoutSpaces } from "../texts";
import { officialLatentTraits } from "./latent-traits";
import { placeOf } from "./talent-places";

type Change = (sheet: SheetContent) => void;

/** 新しいシートを change で書き換えて、閲覧画面で開く */
function open(change: Change = () => {}, opening: Partial<ViewOpening<SheetContent>> = {}) {
  const content = newSheet();
  change(content);
  const page = mount(ViewPage, {
    attachTo: document.body,
    props: {
      officialLatentTraits,
      id: "aB3xY9",
      opening: {
        playerName: "遊ぶ人",
        secrecy: "",
        version: { savedAt: 1_800_000_000, name: "" },
        content,
        image: "",
        isAuthor: false,
        isPast: false,
        ...opening,
      },
    },
  });
  return {
    page,
    /** 当てはまる要素の、空白を除いた文字 */
    texts: (selector: string) => textsIn(page, selector),
    press: (name: string) =>
      page
        .findAll("button")
        .find((button) => button.text() === name)!
        .trigger("click"),
  };
}

/** 項目名を付けた値を、項目名から引く */
const fieldsIn = ({ page }: ReturnType<typeof open>, selector: string) =>
  Object.fromEntries(
    page.findAll(`${selector} .labeled`).map((field) => {
      const [name, ...values] = [...field.element.children].map((child) =>
        withoutSpaces(child.textContent),
      );
      return [name, values.join(" ")];
    }),
  );

it("神我狩の名前と権利表記と、このシートの操作と、キャラクター画像を出す", () => {
  const { page, texts } = open(undefined, { image: "/api/images/x", isAuthor: true });
  expect(headerItems(page)).toEqual(
    expect.arrayContaining(["神我狩 /kamigakari/", "編集 /kamigakari/aB3xY9/edit", "出力"]),
  );
  expect(texts("footer p")).toEqual([
    "(C)力造／N.G.P.／DucQrews／アークライト／新紀元社「武装伝奇RPG神我狩」",
  ]);
  expect(page.get(".image img").attributes("src")).toBe("/api/images/x");
});

describe("項目", () => {
  it("自由に書ける欄の値を、1 つ残らず出す", () => {
    const sheet = newSheet();
    sheet.acquiredTitles = [emptyAcquiredTitle()];
    sheet.belongings = [emptyBelonging()];
    sheet.lifeMultiplier.changed = true;
    sheet.gold.auto = false;
    sheet.regulation.method = "exp";
    for (const item of sheet.accessories) item.effects[0]!.bonuses[0]!.target = "装甲";
    // 武器と盾の欄は種別で変わるので、種別ごとのテストで確かめる
    sheet.handItems = [];
    const { unit, design, ...shown } = sheet;

    /** 欄ごとに違う数と、その数を入れた欄の場所 */
    const places = new Map<number, string>();
    /** 組の中の欄のうち、数か、数を文字にしたものを受け付ける欄に、欄ごとに違う数を入れる */
    function fill(values: Record<string, unknown>, place: string) {
      for (const [name, before] of Object.entries(values)) {
        const here = `${place}.${name}`;
        if (typeof before === "object") {
          fill(before as Record<string, unknown>, here);
          continue;
        }
        const number = 70_001 + places.size;
        values[name] = [number, String(number)].find((value) => {
          values[name] = value;
          return accepts(readSheet, { ...shown, unit, design });
        });
        if (values[name] === undefined) values[name] = before;
        else places.set(number, here);
      }
    }
    fill(shown, "");

    const { page } = open((content) => Object.assign(content, shown));
    const text = page.get("main").text().replaceAll(",", "");
    expect(places.size).toBeGreaterThan(100);
    expect([...places].filter(([number]) => !text.includes(String(number)))).toEqual([]);
  });

  it("種族とプロフィールと、世界干渉LVと経験値を出す", () => {
    const page = open((sheet) => {
      changeLevel(sheet, 3);
      Object.assign(sheet.regulation, { method: "exp", exp: 1300 });
      sheet.race = { ...sheet.race, name: "架空の種族", abilityType: "戦士" };
      Object.assign(sheet.profile, { 種族特典: "《技》", 年齢: "17", 組織: "**学園**" });
    });
    expect(fieldsIn(page, "#profile")).toEqual({
      世界干渉LV: "3",
      使用した経験値: "250",
      残りの経験値: "1,050",
      経験値の総計: "1,300",
      種族: "架空の種族",
      能力値タイプ: "戦士",
      種別: "人型",
      種族特典: "《技》",
      表の職業: "",
      組織: "学園",
      年齢: "17",
      性別: "",
      身長: "",
      体重: "",
    });
  });

  it("能力値と戦闘値を、足す順に出す", () => {
    const { texts } = open((sheet) => {
      changeLevel(sheet, 2);
      sheet.growths = [["体力"]];
      sheet.creationBonus = "体力";
      sheet.race.abilities.体力 = 10;
      sheet.abilityExtra.体力 = 2;
      sheet.occupationExtra.体力 = 3;
      sheet.checkExtra.体力 = 4;
      sheet.diceExtra.体力 = 1;
      sheet.derivedExtra.物D = 5;
      sheet.mainTitle.modifiers.物D = 6;
      sheet.battleExtra.物D = 7;
      sheet.totalExtra.物D = 8;
      sheet.moveExtra.簡易移動 = 2;
      sheet.spiritLimit = 6;
      Object.assign(sheet.handItems[0]!, { name: "剣", modifiers: { damage: 9, initiative: "" } });
      Object.assign(sheet.accessories[0]!, {
        effects: [
          {
            ...emptyItemEffect(),
            bonuses: [
              { target: "体力判定", value: 5 },
              { target: "魔法攻撃の対象", value: 1 },
            ],
          },
        ],
      });
    });
    expect(texts(".abilities tbody tr")[0]).toBe("体力101211434526213D");
    expect(texts(".derived tbody tr")[0]).toBe("物D7512");
    expect(texts(".derived p")).toEqual(["霊力の上限6個"]);
    expect(texts(".combat-row").map((row) => row.split("物D")[1]!.split("魔D")[0])).toEqual([
      "12",
      "6",
      "7",
      "25",
      "9",
      "8",
      "42",
      "",
    ]);
    expect(texts(".ability-tables tbody tr")).toContain("簡易移動1023マス");
    expect(texts(".ability-tables tbody tr").slice(-2)).toEqual([
      "物理攻撃＋0マス＋0体＋0",
      "魔法攻撃＋0マス＋1体＋0",
    ]);
  });

  it("計算の仕方を変える選択は、選んだものだけを出す", () => {
    const shown = ({ texts }: ReturnType<typeof open>) =>
      [".derived p", "#equipment p", "#sessions .memo"].flatMap(texts);
    expect(shown(open())).toEqual(["霊力の上限4個"]);
    const page = open((sheet) => {
      sheet.lifeMultiplier = { changed: true, value: 6 };
      sheet.equipsMultipleWeapons = true;
      sheet.explorerSet = "体力型";
    });
    expect(shown(page)).toEqual([
      "生命力の「LV×3」の倍率を変更：LV×6",
      "霊力の上限4個",
      "武器を2つ以上装備できるタレントを取得済み",
      "探索者セット：体力型",
    ]);
  });

  it("武器の種別で値が分かれる戦闘値は、種別ごとに出す", () => {
    const { texts } = open((sheet) => {
      sheet.equipsMultipleWeapons = true;
      sheet.handItems = [
        { ...emptyHandItem({ kind: "肉弾武器" }), name: "剣", check: 1 },
        { ...emptyHandItem({ kind: "射撃武器" }), name: "銃", check: 2, marked: true },
      ];
    });
    expect(texts(".total .物理攻撃")).toEqual(["命中肉弾1射撃2", "物D肉弾0射撃※0"]);
  });

  it("ライフパスは全部の行を、称号は追加した空の行を除いて出す", () => {
    const { texts } = open((sheet) => {
      sheet.lifePath.経緯 = { name: "偶然", description: "[石](https://example.com/)を拾った" };
      Object.assign(sheet.mainTitle, { name: "主", type: "A" });
      Object.assign(sheet.subTitle, { name: "副", type: "B" });
      sheet.acquiredTitles = [emptyAcquiredTitle(), { name: "三", type: "A", level: "5" }];
    });
    expect(texts("#life-path tbody tr")).toEqual([
      "経緯偶然石を拾った",
      "霊紋の位置",
      "霊紋の形状",
      "目的",
    ]);
    expect(texts("#titles tbody tr")).toEqual(["メイン称号主A", "サブ称号副B", "3つ目の称号三A5"]);
  });

  it("「潜在特性・タレント」の表のいちばん上に、潜在特性を出す", () => {
    const page = open((sheet) => (sheet.talentFrames[0]!.talents[0]!.name = "《技》"));
    expect(page.texts("#talents h2")).toEqual(["潜在特性・タレント"]);
    expect(page.texts(".mark")).toEqual(["潜在作成時", "潜在作成時", "▲作成時"]);
    expect(page.texts(".talent b")).toEqual(["結", "燃", "《技》"]);
    expect(fieldsIn(page, ".talent-place:first-child")).toEqual({
      名称: "結",
      タイミング: "開始",
      距離: "戦闘地帯",
      対象: "範囲",
      コスト: "なし",
      制限: "1戦闘中1回",
      取得元: "",
      参照: "架空p1",
    });
    expect(page.texts(".effect")).toEqual(["架空の効果", "別の効果", ""]);
  });

  it("タレントの候補は、作者にも出さない", () => {
    const { page } = open(
      (sheet) => (sheet.talentCandidates = [placeOf("《候補の技》")]),
      { isAuthor: true },
    );
    expect(page.text()).not.toContain("候補");
  });

  it("タレントは、空の行を除いて、枠の印と全部の欄を出す", () => {
    const page = open((sheet) => {
      const talent = { ...emptyTalent(), name: "《技》" };
      sheet.talentFrames[0]!.talents = [
        {
          ...talent,
          mark: "●",
          timing: "攻撃",
          range: "近接状態",
          target: "1体",
          cost: "奇",
          changedCosts: ["なし", ""],
          alternativeCosts: ["ゾロ目", ""],
          paidCounts: [1, ""],
          limit: "1ターン中1回",
          source: "共通",
          effect: "**足す**",
          reference: "基本 p79",
        },
        { ...talent, name: "《足した技》", limit: "―" },
        emptyTalent(),
      ];
    });
    expect(page.texts(".種族 .mark")).toEqual(["▲作成時", "┗"]);
    expect(fieldsIn(page, ".種族 .talent:nth-child(1)")).toEqual({
      名称: "●《技》",
      タイミング: "攻撃",
      距離: "近接状態",
      対象: "1体",
      コスト: "奇→なし 代替ゾロ目 消費済み1個",
      制限: "1ターン中1回",
      取得元: "共通",
      参照: "基本p79",
    });
    expect(page.texts(".種族 .effect")).toEqual(["足す", ""]);
    expect(fieldsIn(page, ".種族 .talent:nth-child(2)")).toMatchObject({
      名称: "《足した技》",
      コスト: "",
      制限: "―",
    });
  });

  it.each([
    {
      title: "両片手の肉弾武器",
      item: {
        kind: "肉弾武器",
        usage: "両片手",
        heldInBothHands: true,
        shape: "剣",
        range: "近接",
        check: 1,
        modifiers: { damage: 2, initiative: -1 },
        bothHandsModifiers: { damage: 4, initiative: 0 },
      },
      head: "品肉弾武器・両片手（今は両手）",
      fields: {
        形状: "剣",
        距離: "近接",
        命中: "1",
        "物D（片手）": "2",
        "行動値（片手）": "-1",
        "物D（両手）": "4",
        "行動値（両手）": "0",
      },
      attack: ["武器攻撃命中2D＋1物D4"],
    },
    {
      title: "名称に「※」が付く射撃武器",
      item: { kind: "射撃武器", usage: "両手", marked: true, target: "1体", equipped: false },
      head: "未装備※品射撃武器・両手",
      fields: { 対象: "1体", 戦闘値の物D: "足さない" },
      attack: ["この武器だけを装備した時の武器攻撃命中2D＋0物D0"],
    },
    {
      title: "名称に「※」が付いて戦闘値を足す射撃武器",
      item: { kind: "射撃武器", marked: true, addsBattleDamage: true },
      head: "※品射撃武器・片手",
      fields: { 戦闘値の物D: "足す" },
      attack: ["武器攻撃命中2D＋0物D0"],
    },
    {
      title: "魔法武器",
      item: { kind: "魔法武器", resist: "半減", attribute: "火", rank: "2", memo: "備", reference: "頁" },
      head: "品魔法武器・片手",
      fields: { 抵抗: "半減", 属性: "火", ランク: "2", 備考: "備", 参照: "頁" },
      attack: ["武器攻撃発動2D＋0魔D0"],
    },
    {
      title: "盾",
      item: { kind: "盾", values: { 回避: 1, 行動値: "", 装甲: 3, 結界: "" } },
      head: "品盾・片手",
      fields: { 回避: "1", 装甲: "3" },
      attack: [],
    },
  ] as const)("$title の、空でない欄を出す", ({ item, head, fields, attack }) => {
    const page = open((sheet) => {
      sheet.handItems = [{ ...emptyHandItem(), name: "品", ...(item as object) }];
    });
    expect(page.texts("article .line:first-child")).toEqual([head]);
    expect(fieldsIn(page, "article")).toEqual(fields);
    expect(page.texts(".attack")).toEqual(attack);
  });

  it("鎧と装飾と、入力がある追加効果を出す", () => {
    const { texts } = open((sheet) => {
      Object.assign(sheet.armors[0]!, {
        name: "服",
        values: { 回避: "", 行動値: "", 装甲: 3, 結界: "" },
      });
      Object.assign(sheet.accessories[1]!, {
        name: "輪",
        part: "手",
        effects: [
          emptyItemEffect(),
          { ...emptyItemEffect(), bonuses: [{ target: "", value: 1 }] },
          { ...emptyItemEffect(), name: "守", description: "__固い__", bonuses: [{ target: "装甲", value: 2 }, emptyBonus()] },
        ],
      });
    });
    expect(texts("#equipment article")).toEqual(["服装甲3", "輪部位手守固い装甲2"]);
    expect(texts("#equipment .effect")).toEqual(["守固い装甲2"]);
  });

  it.each([
    { title: "制限", effect: { limit: "1戦闘中1回" }, text: "守制限1戦闘中1回" },
    { title: "制限がないこと", effect: { limit: "―" }, text: "守制限―" },
    {
      title: "全部の欄",
      effect: { description: "固い", limit: "1戦闘中1回", price: 300, bonuses: [{ target: "装甲", value: 2 }] },
      text: "守固い装甲2制限1戦闘中1回価格300G",
    },
  ] as const)("追加効果の$titleを出す", ({ effect, text }) => {
    const { texts } = open((sheet) => {
      Object.assign(sheet.armors[0]!, {
        name: "服",
        effects: [{ ...emptyItemEffect(), name: "守", ...effect }],
      });
    });
    expect(texts("#equipment .effect")).toEqual([text]);
  });

  it("装備品と追加効果の価格は、書いてある時だけ出す", () => {
    const { texts } = open((sheet) => {
      sheet.armors[0]!.price = 1000;
      sheet.accessories[0]!.name = "輪";
      sheet.accessories[1]!.effects = [
        { ...emptyItemEffect(), price: 0 },
        { ...emptyItemEffect(), name: "守" },
      ];
    });
    expect(texts("#equipment article")).toEqual(["価格1,000G", "輪", "価格0G守"]);
  });

  it.each([
    { title: "自動計算", gold: { auto: true, amount: "" }, text: "4,300G" },
    { title: "書いた文字", gold: { auto: false, amount: "たくさん" }, text: "たくさんG" },
  ])("所持金は$title の「$text」を出す", ({ gold, text }) => {
    const { texts } = open((sheet) => Object.assign(sheet, { gold, transactions: "水::-700" }));
    expect(texts("#gold .content")).toEqual([text]);
  });

  it("所持品は、空の行を除いて、種別ごとの表で出す", () => {
    const { texts } = open((sheet) => {
      sheet.belongings = [
        { ...emptyBelonging(), name: "紐", count: "" },
        { ...emptyBelonging(), name: "真紅の断片", count: 3, kind: "素材" },
        { ...emptyBelonging(), name: "写真", kind: "思い出" },
        emptyBelonging(),
        { ...emptyBelonging(), name: "薬二", count: 2, kind: "消耗", effect: "**回復**" },
        { ...emptyBelonging(), name: "薬一", kind: "消耗" },
      ];
    });
    expect(texts("#belongings h3")).toEqual(["消耗", "素材", "思い出", "種別なし"]);
    expect(texts("#belongings table")).toEqual([
      "名称個数効果薬二2回復薬一1",
      "名称個数効果真紅の断片3",
      "名称個数効果写真1",
      "名称個数効果紐",
    ]);
  });

  it("価格を書いた所持品がある時は、所持品の表に価格の列を足す", () => {
    const { texts } = open((sheet) => {
      sheet.belongings = [
        { ...emptyBelonging(), name: "薬", kind: "消耗", price: 100 },
        { ...emptyBelonging(), name: "紐", effect: "結ぶ" },
      ];
    });
    expect(texts("#belongings table")).toEqual([
      "名称個数価格効果薬1100G",
      "名称個数価格効果紐1結ぶ",
    ]);
  });

  it("複数行の文字の書式を変換して出す", () => {
    const { page, texts } = open((sheet) => {
      sheet.transactions = "水::-500";
      sheet.memo = "- 長い髪";
      sheet.freeHistory = "昔のこと";
    });
    expect(["transactions", "memo", "free-history"].map((id) => texts(`#${id}`)[0])).toEqual([
      "収支履歴収支履歴を展開水::-500",
      "容姿・経歴・その他メモ長い髪",
      "履歴（自由記入）昔のこと",
    ]);
    expect(page.find("#memo li").text()).toBe("長い髪");
    expect(page.find("#transactions .expense").text()).toBe("-500");
  });

  it("コメントアウトの行だけの収支履歴と自由記入の履歴は出さない", () => {
    const { page } = open((sheet) => {
      sheet.transactions = "//水::-500";
      sheet.freeHistory = "//昔のこと\n//今のこと";
    });
    expect(page.find("#transactions").exists()).toBe(false);
    expect(page.find("#free-history").exists()).toBe(false);
  });

  it("収支履歴は、展開するまで高さを決めて出す", async () => {
    const { page, press } = open((sheet) => (sheet.transactions = "水::-500"));
    const limited = () => page.get("#transactions").classes("limited");
    const states = [limited()];
    await press("収支履歴を展開");
    states.push(limited());
    await press("収支履歴を畳む");
    states.push(limited());
    expect(states).toEqual([true, false, true]);
  });

  it("感情とコネクションを出す", () => {
    const page = open((sheet) => {
      sheet.emotions[3] = { target: "宿敵", feeling: "対抗心" };
      sheet.connections = [{ name: "主人", relation: "取引先", memo: "安い" }];
    });
    expect(page.texts("#emotions tbody tr")).toEqual(["④宿敵対抗心"]);
    expect(page.texts("#connections tbody tr")).toEqual(["主人取引先安い"]);
  });
});

it("新しいシートのままの項目は「なし」か空で出して、収支履歴と自由記入の履歴を出さない", () => {
  const { page, texts } = open();
  expect(page.findAll("main section").map(({ element }) => element.id).toSorted()).toEqual([
    "abilities",
    "belongings",
    "connections",
    "emotions",
    "equipment",
    "gold",
    "life-path",
    "memo",
    "profile",
    "sessions",
    "talents",
    "titles",
  ]);
  const contents = ["equipment", "belongings", "emotions", "connections", "memo"].map(
    (id) => texts(`#${id} .content`)[0],
  );
  expect(texts("#talents .mark")).toEqual(["潜在作成時", "潜在作成時"]);
  expect(contents).toEqual(["武器・盾なし鎧なし装飾なし", "なし", "なし", "なし", ""]);
  expect(texts("#sessions .session")).toEqual([
    "キャラクター作成（LV1）経験値0G5,000",
    "取得総計経験値0G5,000",
  ]);
});

describe("タレントの効果の折り畳み", () => {
  const withTalents = (count: number) => (sheet: SheetContent) => {
    const [frame] = sheet.talentFrames;
    frame!.talents = Array.from({ length: count }, () => ({ ...emptyTalent(), effect: "効" }));
  };

  // 畳む行には、潜在特性の 2 行も入る
  it.each([
    { count: 10, folded: 0, button: "効果を折畳む", next: "効果を全展開" },
    { count: 11, folded: 13, button: "効果を全展開", next: "効果を折畳む" },
  ])("書いたタレントが $count 行の時に初めから畳むのは $folded 行", async ({ count, folded, button, next }) => {
    const { page, texts, press } = open(withTalents(count));
    // 畳んだ行は、選ぶと効果が見えるように、キーでも選べる
    const foldedRows = () => page.findAll('.folded[tabindex="0"]').length;
    expect([foldedRows(), page.findAll(".folded").length]).toEqual([folded, folded]);
    expect(texts("#talents .tools")).toEqual([button]);
    await press(button);
    expect(foldedRows()).toBe(count + 2 - folded);
    expect(texts("#talents .tools")).toEqual([next]);
  });
});

describe("セッション履歴", () => {
  const session = { ...emptySession(), gm: "進" };

  it("書いた式のままの経験値と、GM の入力がある行だけの番号と、備考を出す", () => {
    const { texts } = open((sheet) => {
      sheet.regulation = { method: "exp", level: 1, exp: 1300, gold: 5000, memo: "作成の備考" };
      sheet.sessions = [
        { ...session, date: "1/1", title: "一", exp: "100+20", gold: "1000", members: "甲、乙,丙 丁" },
        emptySession(),
        { ...session, title: "二", gm: "" },
        { ...session, title: "三", memo: "備" },
      ];
    });
    expect(texts("#sessions .session")).toEqual([
      "キャラクター作成経験値1,300G5,000作成の備考",
      "No.1日付1/1タイトル一経験値100+20G1,000GM進参加者甲乙丙丁",
      "No.日付タイトル二経験値GGM参加者",
      "No.2日付タイトル三経験値GGM進参加者備",
      "取得総計経験値1,420G6,000",
    ]);
  });

  it.each([
    { members: "甲、乙,丙 丁　戊", names: ["甲", "乙", "丙", "丁", "戊"] },
    { members: " 甲、, 乙 ", names: ["甲", "乙"] },
    { members: "[山田 甲#aB3xY9]、**乙**さん", names: ["山田 甲", "乙さん"] },
    { members: "", names: [] },
  ])("参加者「$members」を $names に分ける", ({ members, names }) => {
    const { page } = open((sheet) => {
      sheet.sessions = [{ ...session, members }];
    });
    expect(page.findAll(".members > *").map((member) => member.text())).toEqual(names);
  });

  it("長い履歴は、初めは終わりの方だけを出して、「履歴を展開」で全部を出す", async () => {
    const { texts, press } = open((sheet) => {
      sheet.sessions = Array.from({ length: 8 }, () => ({ ...session }));
    });
    const shown = () => [
      texts("#sessions .narrow").map((text) => text.replace("No.", "")).join(""),
      texts(".omitted").length,
    ];
    expect(shown()).toEqual(["45678", 1]);
    await press("履歴を展開");
    expect(shown()).toEqual(["12345678", 0]);
    await press("履歴を畳む");
    expect(shown()).toEqual(["45678", 1]);
  });

  it("短い履歴には、展開のボタンを出さない", () => {
    expect(open().texts("#sessions button")).toEqual([]);
  });
});

describe("秘匿したシート", () => {
  const fill: Change = (sheet) => {
    Object.assign(sheet, { epithet: "二つ名", name: "名前", kana: "ふりがな", tags: "友" });
    Object.assign(sheet, { memo: "メモ", freeHistory: "自由な履歴", transactions: "水::5" });
    Object.assign(sheet.profile, { 年齢: "17", 性別: "女", 組織: "学園" });
    changeLevel(sheet, 9);
    sheet.talentFrames[0]!.talents[0]!.name = "技";
    sheet.belongings = [{ ...emptyBelonging(), name: "水", kind: "消耗", price: 100 }];
    sheet.connections = [];
    sheet.sessions[0]!.title = "第一話";
  };
  /** ほかの人に渡る中身で開く */
  const openAsOther = (secrecy: ViewOpening["secrecy"]) => {
    const sheet = newSheet();
    fill(sheet);
    const version = isFullyHidden(secrecy) ? undefined : { savedAt: 1_800_000_000, name: "" };
    return open(undefined, { secrecy, version, content: sheetForOthers(sheet, secrecy) });
  };

  it.each([
    {
      secrecy: "battle",
      shown: ["二つ名", "名前", "ふりがな", "17", "女", "メモ", "自由な履歴"],
      tags: ["友"],
      about: ["2027-01-1517:00", "プレイヤー：遊ぶ人"],
    },
    { secrecy: "all", shown: [], tags: [], about: ["プレイヤー：遊ぶ人"] },
  ] as const)("「$secrecy」でほかの人に見せる値は $shown と $tags と $about だけ", ({ secrecy, shown, tags, about }) => {
    const { page, texts } = openAsOther(secrecy);
    expect(texts("main .formatted")).toEqual(shown);
    expect(texts(".tags a")).toEqual(tags);
    expect(page.findAll('main [aria-label="非公開"]').length).toBeGreaterThan(150);
    expect(texts(".title p")).toEqual(about);
  });

  it("行の数は元のシートによらず、開くたびに決めた範囲から選ぶ", () => {
    const counts = Array.from({ length: 30 }, () => {
      const { page } = openAsOther("all");
      const count = (selector: string) => page.findAll(selector).length;
      const counted = {
        talents: count(".talent"),
        belongings: count("#belongings tbody tr"),
        connections: count("#connections tbody tr"),
        sessions: count("#sessions .session"),
      };
      page.unmount();
      return counted;
    });
    const of = (name: keyof (typeof counts)[number]) =>
      [...new Set(counts.map((each) => each[name]))].toSorted((a, b) => a - b);
    expect(of("talents")).toEqual([8, 9, 10]);
    expect(of("belongings")).toEqual([1, 2, 3]);
    expect(of("connections")).toEqual([1, 2, 3]);
    expect(of("sessions")).toEqual([2]);
  });

  it("作者には、全部の値を見せる", () => {
    const { page, texts } = open(fill, { secrecy: "all", isAuthor: true });
    expect(page.find('[aria-label="非公開"]').exists()).toBe(false);
    expect(texts(".talent b")).toEqual(["結", "燃", "技"]);
    expect(texts("#sessions .session")).toHaveLength(3);
  });
});
