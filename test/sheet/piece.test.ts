import { describe, expect, it } from "vitest";
import { ccfoliaText } from "../../src/sheet/ccfolia";
import type { CommonContent } from "../../src/sheet/content";
import { readDesign } from "../../src/sheet/design";
import { pieceOf } from "../../src/sheet/piece";
import type { Piece } from "../../src/sheet/piece";
import { udonariumXml, udonariumZipOf } from "../../src/sheet/udonarium";
import { readUnitSettings } from "../../src/sheet/unit";
import type { UnitSettings } from "../../src/sheet/unit";
import { filesInZip } from "../zip-files";

const url = "https://site.test/game/aB3xY9";

const introduction = {
  items: [
    { label: "種族", value: "<人>" },
    { label: "性別", value: "" },
  ],
  lines: ["<人> / ", "称号"],
  note: "一行目\n二行目",
};

describe("シートから作るコマ", () => {
  const make = (
    names: Partial<CommonContent>,
    unit: Partial<UnitSettings> = {},
    about = introduction,
  ) => {
    const content: CommonContent = {
      format: 1,
      design: readDesign(undefined),
      tags: "",
      name: "",
      kana: "",
      epithet: "",
      ...names,
      unit: { ...readUnitSettings(undefined), ...unit },
    };
    const calculated = {
      values: {},
      statuses: { 命: "3/3", 速: "5" },
      variables: [{ name: "体", value: -2 }],
      preset: "2D6+{体}",
    };
    return pieceOf(content, calculated, about, url);
  };

  it("コマの設定と計算の値から作って、変数の定義の行をパレットから分ける", () => {
    const piece = make(
      { name: "名", kana: "|な《ナ》" },
      {
        color: "#112233,赤, #AABBCC",
        hiddenStatuses: ["速"],
        statuses: [{ label: "盾", value: "弱" }],
        usesVariables: true,
        palettePlace: "end",
        palette: "//自分=1+2\n//覚え書き\n2D6+{自分}",
      },
    );
    expect(piece).toEqual({
      name: "名",
      characterName: "",
      kana: "な",
      url,
      introduction,
      colors: ["#112233", "#AABBCC"],
      statuses: [
        { label: "命", value: "3/3" },
        { label: "盾", value: "弱" },
      ],
      variables: [
        { label: "自分", value: "1+2" },
        { label: "体", value: "-2" },
      ],
      palette: "2D6+{体}\n//覚え書き\n2D6+{自分}",
    });
  });

  it.each([
    { displayName: "**表示**", name: "|名《な》", epithet: "二つ名", expected: ["表示", "名"] },
    { displayName: "", name: "|名《な》", epithet: "二つ名", expected: ["名", ""] },
    { displayName: "", name: "", epithet: "二つ名", expected: ["二つ名", ""] },
  ])("表示名「$displayName」と名前「$name」と二つ名「$epithet」のコマの名前と、別に書くキャラクター名は $expected", ({
    displayName,
    expected,
    ...names
  }) => {
    const { name, characterName } = make(names, { displayName });
    expect([name, characterName]).toEqual(expected);
  });

  it("紹介のメモから、コメントアウトの行の文字を消す", () => {
    const { note } = make({}, {}, { ...introduction, note: "**前**\n//覚え書き\n後" }).introduction;
    expect(note).toBe("**前**\n\n後");
  });
});

const piece: Piece = {
  name: "甲<乙>",
  characterName: "丙",
  kana: "へい",
  url,
  introduction,
  colors: ["#112233", "#AABBCC"],
  statuses: [
    { label: "命", value: "3/10" },
    { label: "速", value: "5" },
    { label: "盾", value: '"弱"' },
  ],
  variables: [
    { label: "体", value: "-2" },
    { label: "半", value: "10/2" },
  ],
  palette: "2D6+{体}>=? 判定\n二行目",
};

describe("ユドナリウムのコマ", () => {
  it("「数/数」のステータスだけを増減できる値にして、記号を文字参照で書く", () => {
    const lines = udonariumXml(piece, "Dice", "ab12").split("\n");
    expect(lines).toEqual([
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<character location.name="table" location.x="0" location.y="0" posZ="0" rotate="0" roll="0" chatColorCode.0="#112233" chatColorCode.1="#AABBCC">',
      '<data name="character">',
      '<data name="image"><data name="imageIdentifier" type="image">ab12</data></data>',
      '<data name="common"><data name="name">甲&#60;乙&#62;</data><data name="size">1</data></data>',
      '<data name="detail"><data name="リソース"><data name="命" type="numberResource" currentValue="3">10</data>' +
        '<data name="速">5</data><data name="盾">&#34;弱&#34;</data></data>' +
        '<data name="情報"><data name="種族">&#60;人&#62;</data><data name="性別"></data><data name="説明" type="note">一行目',
      `二行目</data><data name="URL">${url}</data></data>` +
        '<data name="変数"><data name="体">-2</data><data name="半">10/2</data></data></data>',
      "</data>",
      '<chat-palette dicebot="Dice" paletteColor="#112233">2D6+{体}&#62;=? 判定',
      "二行目</chat-palette>",
      "</character>",
      "",
    ]);
  });

  it("色と変数がないコマには、その要素を作らない", () => {
    const xml = udonariumXml({ ...piece, colors: [], variables: [] }, "Dice", "");
    expect(xml).not.toMatch(/chatColorCode|name="変数"/);
    expect(xml).toContain('paletteColor=""');
  });

  it("ZIP には、渡した名前のフォルダに、画像と、画像の SHA-256 を書いた XML を入れる", async () => {
    const image = new Blob(["画像"], { type: "image/webp" });
    const withImage = await udonariumZipOf("名", piece, "Dice", image);
    const files = filesInZip(new Uint8Array(await withImage.arrayBuffer()));
    expect(Object.keys(files)).toEqual(["名/image.webp", "名/名.xml"]);
    const hash = new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode("画像")),
    ).toHex();
    expect(new TextDecoder().decode(files["名/名.xml"])).toBe(udonariumXml(piece, "Dice", hash));

    const without = await udonariumZipOf("名", piece, "Dice");
    expect(Object.keys(filesInZip(new Uint8Array(await without.arrayBuffer())))).toEqual([
      "名/名.xml",
    ]);
  });
});

describe("ココフォリアのコマ", () => {
  const dataOf = (changed: Partial<Piece> = {}) =>
    JSON.parse(ccfoliaText({ ...piece, ...changed }, { label: "速", value: "7" })) as unknown;

  it("行動順のステータスと同じ名前の値は除いて、数の値は増減できる値に、ほかの値と変数は文字の値に入れる", () => {
    expect(dataOf()).toEqual({
      kind: "character",
      data: {
        name: "甲<乙>",
        memo: "丙\n(へい)\n<人> / \n称号",
        externalUrl: url,
        initiative: 7,
        status: [{ label: "命", value: 3, max: 10 }],
        params: [
          { label: "盾", value: '"弱"' },
          { label: "体", value: "-2" },
          { label: "半", value: "10/2" },
        ],
        color: "#112233",
        commands: "2D6+{体}>=? 判定\n二行目",
      },
    });
  });

  it("最大値のない数の値も、増減できる値に入れる。色やふりがながなければ、書かない", () => {
    const blank = { characterName: "", kana: "", variables: [], colors: [] };
    expect(dataOf({ ...blank, statuses: [{ label: "魂", value: "4" }] })).toEqual({
      kind: "character",
      data: {
        name: "甲<乙>",
        memo: "<人> / \n称号",
        externalUrl: url,
        initiative: 7,
        status: [{ label: "魂", value: 4 }],
        params: [],
        commands: "2D6+{体}>=? 判定\n二行目",
      },
    });
  });
});
