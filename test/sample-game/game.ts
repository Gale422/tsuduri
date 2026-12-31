import type { GameInfo } from "../../src/common/game-info";
import { numberOf } from "../../src/common/number-field-value";
import type { NumberFieldValue } from "../../src/common/number-field-value";
import { fields, number, numberField, text } from "../../src/common/reader";
import { commonContentReaders, commonEntryNames } from "../../src/sheet/content";
import type { CommonContent } from "../../src/sheet/content";
import type { CommonListValues } from "../../src/sheet/list";
import type { SheetOutput } from "../../src/sheet/output";

/** どのゲームでも同じ部分を確かめるための、架空のゲーム */
export const sampleGame: GameInfo = {
  game: "sample",
  gameName: "見本のゲーム",
  rights: "(C)見本",
  diceBot: "SampleDice",
  initiative: "速さ",
  rounding: Math.floor,
};

/** 見本のゲームのシートの中身 */
export interface SampleContent extends CommonContent {
  speed: NumberFieldValue;
  memo: string;
}

/** 見本のゲームのシートの中身を読む */
export const readSample = fields<SampleContent>(
  { format: number(1), ...commonContentReaders, speed: numberField(), memo: text() },
  commonEntryNames,
);

/** 新しいシートの中身を changes で書き換えたものを作る */
export const sampleSheet = (changes: Partial<SampleContent> = {}): SampleContent => ({
  ...readSample(undefined),
  ...changes,
});

/** 見本のゲームのシートの出力に要る処理 */
export const sampleOutput: SheetOutput<SampleContent> = {
  readContent: readSample,
  calculate({ speed }) {
    const value = numberOf(speed);
    return {
      values: { total: { speed: value } },
      statuses: { 体: "3/3", 速さ: String(value) },
      variables: [
        { name: "体", value: 3 },
        { name: "速さ", value },
      ],
      preset: "2D6+{速さ} 判定",
    };
  },
  introductionOf: ({ memo }) => ({ items: [], lines: [], note: memo }),
  textOf: ({ name, memo }) => `${name}\n${memo}`,
};

/** 見本のゲームの一覧の行のうち、シートの中身から決まる値 */
export interface SampleListValues extends CommonListValues {
  speed: number;
}
