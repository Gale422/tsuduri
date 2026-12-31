import { describe, expect, it } from "vitest";
import { paletteTextOf } from "../../src/sheet/palette";
import { readUnitSettings } from "../../src/sheet/unit";
import type { UnitSettings } from "../../src/sheet/unit";

const parts = {
  variables: [
    { name: "命中", value: 3 },
    { name: "命中ダイス", value: 2 },
    { name: "回避", value: -1 },
  ],
  preset: "{命中ダイス}D6 判定",
};

const linesOf = (settings: Partial<UnitSettings>, preset = parts.preset) =>
  paletteTextOf({ ...readUnitSettings(undefined), ...settings }, { ...parts, preset }).split("\n");

describe("手動パレットの配置", () => {
  const manual = "手で書いた行";
  const variable = ["", "//命中ダイス=2"];
  it.each([
    { palettePlace: "exchange", palette: "", lines: [parts.preset, ...variable] },
    { palettePlace: "exchange", palette: manual, lines: [manual] },
    { palettePlace: "begin", palette: "", lines: [parts.preset, ...variable] },
    { palettePlace: "begin", palette: manual, lines: [manual, parts.preset, ...variable] },
    { palettePlace: "end", palette: "", lines: [parts.preset, ...variable] },
    { palettePlace: "end", palette: manual, lines: [parts.preset, manual, ...variable] },
  ] as const)("$palettePlace で手動パレットが「$palette」の時の行は $lines", ({ lines, ...settings }) => {
    expect(linesOf({ usesVariables: true, ...settings })).toEqual(lines);
  });
});

it.each([
  { usesVariables: true, lines: ["{命中}", parts.preset, "", "//命中=3", "//命中ダイス=2"] },
  { usesVariables: false, lines: ["{命中}", "2D6 判定", "", "//命中=3"] },
])("変数を使う設定が $usesVariables の時は、手動パレットをそのままにして $lines", ({ usesVariables, lines }) => {
  expect(linesOf({ usesVariables, palettePlace: "begin", palette: "{命中}" })).toEqual(lines);
});

describe("後ろに付ける変数", () => {
  it.each([
    { palette: "一", names: [] },
    { palette: "命中と｛命中｝と{命中", names: [] },
    { palette: "2D6+{命中}", names: ["命中"] },
    { palette: "{回避}と{命中ダイス}", names: ["命中ダイス", "回避"] },
    { palette: "//自分={命中}+1\n2D6+{自分}", names: ["命中"] },
  ])("「$palette」では、使っている $names だけ", ({ palette, names }) => {
    const defined = linesOf({ palette }).slice(palette.split("\n").length + 1);
    expect(defined.map((line) => /^\/\/(.+)=-?\d$/.exec(line)![1])).toEqual(names);
  });

  it("全部を出力する設定なら、使っていない変数も並べる", () => {
    expect(linesOf({ palette: "一", outputsAllVariables: true })).toEqual([
      "一",
      "",
      "//命中=3",
      "//命中ダイス=2",
      "//回避=-1",
    ]);
  });
});

describe("手動パレットとプリセットの書式", () => {
  const text = "|封神《ほうしん》の**太字**と[友#aB3xY9]と[頁](https://example.com/)";
  it.each([
    { plainText: false, line: "|封神《ほうしん》の**太字**と友と頁" },
    { plainText: true, line: "封神(ほうしん)の太字と友と頁" },
  ])("書式を取り除くかが $plainText の時は「$line」", ({ plainText, line }) => {
    expect(linesOf({ palette: text, plainText })).toEqual([line]);
    expect(linesOf({ plainText }, text)).toEqual([line]);
  });

  it.each([
    { title: "ダイスの式", line: "  2D6+3*2>=? (1+2)*3 C(5*3+4) 1D100<=50 " },
    { title: "式の中の変数", line: "{命中ダイス}D6+{命中}" },
    { title: "変数の定義", line: "//自分=3" },
    { title: "候補から選ぶコマンド", line: "choice[甲,乙] と [友#短い]" },
    { title: "改行の印と、行の頭の印", line: "- 一\\n## 二" },
  ])("$title は、書式を取り除いても書いた文字のまま", ({ line }) => {
    for (const plainText of [false, true]) {
      expect(linesOf({ palette: `${line}\n\n${line}`, plainText }).slice(0, 3)).toEqual([
        line,
        "",
        line,
      ]);
    }
  });
});
