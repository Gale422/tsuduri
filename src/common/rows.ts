/** 値の複製を作る。値は JSON で表せるもの */
export function copyOf<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** JSON で表せる 2 つの値の中身が同じか。項目の並ぶ順は問わない */
export function isSame(a: unknown, b: unknown): boolean {
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return a === b;
  const [entries, others] = [Object.entries(a), new Map(Object.entries(b))];
  return (
    Array.isArray(a) === Array.isArray(b) &&
    entries.length === others.size &&
    entries.every(([name, value]) => others.has(name) && isSame(value, others.get(name)))
  );
}

/** 空の行を除く。blank は空の行を作る。行は JSON で表せるもの */
export function withoutBlanks<T>(rows: readonly T[], blank: () => T): T[] {
  return rows.filter((row) => !isSame(row, blank()));
}

/** from の行を to の位置へ移動する。to に行がなければ何もしない */
export function moveRow<T>(rows: T[], from: number, to: number) {
  if (to < 0 || to >= rows.length) return;
  rows.splice(to, 0, ...rows.splice(from, 1));
}
