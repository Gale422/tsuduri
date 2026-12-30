import { numberOf } from "../common/number-field-value";
import type { NumberFieldValue } from "../common/number-field-value";
import type { SheetTable } from "./table";

/** 項目ごとに値を左から順に計算する表の列。項目は表の行になる */
export interface CalculationColumn<Name extends string = string> {
  title: string;
  /**
   * 見出しとマスの class。左の値に足す列は plus、和の列は equals。
   * 和の列のうち、字を少し大きくする列は「equals result」、背景にも色を付けて目立たせる列は「equals main」
   */
  kind?: string;
  /** 値を入力する列の、入力する先と、読み上げの名前のうち項目名の後の部分 */
  field?: { label: string; values: Record<Name, NumberFieldValue> };
  valueOf(name: Name): string | number;
}

/** 値を入力する列を作る */
export const fieldColumn = <Name extends string>(
  title: string,
  label: string,
  values: Record<Name, NumberFieldValue>,
  kind?: string,
): CalculationColumn<Name> => ({
  title,
  kind,
  field: { label, values },
  valueOf: (name) => numberOf(values[name]),
});

/** names の項目ごとに計算した値の表 */
export const calculationTableOf = <Name extends string>(
  names: readonly Name[],
  columns: readonly CalculationColumn<Name>[],
): SheetTable => ({
  columns: columns.map(({ title }) => title),
  rows: names.map((name) => ({
    name,
    values: columns.map(({ valueOf }) => String(valueOf(name))),
  })),
});
