/** 選ぶ欄の選択肢 1 つ。value は保存する値、label は画面に出す文言 */
export interface Choice<Value extends string = string> {
  readonly value: Value;
  readonly label: string;
}

/** label の見出しの下にまとめた選択肢 */
export interface ChoiceGroup {
  readonly label: string;
  readonly choices: readonly Choice[];
}

/** 選択肢の値を、並ぶ順に取り出す */
export const valuesOf = <Value extends string>(choices: readonly Choice<Value>[]): Value[] =>
  choices.map(({ value }) => value);
