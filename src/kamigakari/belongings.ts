import { numberOf } from "../common/number-field-value";
import type { Belonging } from "./sheet";
import { belongingKinds } from "./terms";

/**
 * 所持品から、items と名称が同じものを items の個数だけ取り除く。上の行から取り除き、取り除いて個数が 0 になった行は消す。
 * rest は残りの所持品、lacking は所持品に足りないアイテムで、個数は足りない数
 */
export function takeOut(belongings: readonly Belonging[], items: readonly Belonging[]) {
  let rest = [...belongings];
  const lacking: Belonging[] = [];
  for (const item of items) {
    let needed = numberOf(item.count);
    rest = rest.flatMap((each) => {
      const held = numberOf(each.count);
      const taken = Math.min(held, needed);
      if (each.name !== item.name || taken <= 0) return [each];
      needed -= taken;
      return held === taken ? [] : [{ ...each, count: held - taken }];
    });
    if (needed > 0) lacking.push({ ...item, count: needed });
  }
  return { rest, lacking };
}

/**
 * 所持品を種別ごとに分ける。種別は、候補の順、候補にないものが出てくる順、空の順に並べる。
 * 所持品のない種別は省き、同じ種別の中の順は変えない
 */
export function groupedByKind(belongings: readonly Belonging[]) {
  const written = belongings.map(({ kind }) => kind).filter((kind) => kind !== "");
  const kinds = new Set<string>([...belongingKinds, ...written, ""]);
  return [...kinds]
    .map((kind) => ({ kind, items: belongings.filter((each) => each.kind === kind) }))
    .filter(({ items }) => items.length > 0);
}
