/** query の項目を changes の値に替えた、アドレスの「?」からの部分を作る。changes の値が空の項目は消す */
export function searchWith(query: URLSearchParams, changes: Record<string, string>): string {
  const next = new URLSearchParams(query);
  for (const [name, value] of Object.entries(changes)) {
    if (value === "") next.delete(name);
    else next.set(name, value);
  }
  return `?${next}`;
}
