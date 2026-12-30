/** 数値の入力欄の値。未入力は空の文字列 */
export type NumberFieldValue = number | "";

/** 未入力を 0 とみなした数 */
export function numberOf(value: NumberFieldValue): number {
  return value === "" ? 0 : value;
}
