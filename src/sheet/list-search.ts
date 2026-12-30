import { fullNameOf } from "./list";
import type { CommonListValues, ListOpening, ListRow } from "./list";
import { normalizedTags } from "./tags";

/** 画面に出す一覧の行 */
export type ShownRow<Values extends CommonListValues = CommonListValues> = Partial<Values> &
  Omit<ListRow, "values">;

/** 検索の条件。name はアドレスに書く項目の名前、label は入力欄の名前。choices があれば、その中から選ぶ */
export interface Condition<Row> {
  name: string;
  label: string;
  type?: "number";
  choices?: readonly string[];
  matches(row: Row, value: string): boolean;
  /** 検索の結果に出す、条件の説明 */
  describe(value: string): string;
}

/** 一覧の表の列。並べ替えられる列だけが sort を持つ */
export interface Column<Row> {
  title: string;
  /** name はアドレスに書く並べ替えの名前 */
  sort?: { name: string; descending: boolean; key(row: Row): string | number | undefined };
}

/** 大文字と小文字を区別せずに、text の中に part があるか */
const contains = (text: string, part: string) => text.toLowerCase().includes(part.toLowerCase());

/** どのゲームの一覧でも使える検索の条件 */
export const commonConditions: readonly Condition<ShownRow>[] = [
  {
    name: "tag",
    label: "タグ",
    matches: ({ tags }, value) => tags?.includes(normalizedTags(value)) ?? false,
    describe: (value) => `タグ「${value}」`,
  },
  {
    name: "name",
    label: "名前",
    matches: (row, value) => contains(fullNameOf(row), value),
    describe: (value) => `名前に「${value}」を含む`,
  },
  {
    name: "player",
    label: "PL名",
    matches: ({ player }, value) => contains(player, value),
    describe: (value) => `PL名に「${value}」を含む`,
  },
];

/** どのゲームの一覧にも出す列 */
export const commonColumns = {
  name: {
    title: "名前",
    sort: { name: "name", descending: false, key: ({ name, epithet }) => name || epithet },
  },
  player: {
    title: "プレイヤー",
    sort: { name: "player", descending: false, key: ({ player }) => player },
  },
  tags: { title: "タグ" },
  savedAt: {
    title: "更新日時",
    sort: { name: "date", descending: true, key: ({ savedAt }) => savedAt ?? undefined },
  },
} satisfies Record<string, Column<ShownRow>>;

/** 一覧画面に出す行 */
export const shownRowsOf = <Values extends CommonListValues>(
  opening: ListOpening<Values>,
): ShownRow<Values>[] => opening.map(({ values, ...common }) => ({ ...values, ...common }));

/** 行を key の値の順に並べ替える。値がない行は最後に並べ、値が同じ行の順は変えない */
export function sorted<Row>(
  rows: readonly Row[],
  { descending, key }: NonNullable<Column<Row>["sort"]>,
): Row[] {
  const sign = descending ? -1 : 1;
  return rows.toSorted((a, b) => {
    const [first, second] = [key(a), key(b)];
    if (first === undefined) return second === undefined ? 0 : 1;
    if (second === undefined) return -1;
    return first < second ? -sign : first > second ? sign : 0;
  });
}
