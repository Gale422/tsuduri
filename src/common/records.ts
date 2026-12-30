/** names の名前ごとに make で値を作り、名前から値を引けるオブジェクトにする */
export function recordOf<K extends string, V>(
  names: readonly K[],
  make: (name: K) => V,
): Record<K, V> {
  return Object.fromEntries(names.map((name) => [name, make(name)])) as Record<K, V>;
}

/** 数の合計。空の配列なら 0 */
export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
