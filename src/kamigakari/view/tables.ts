import { withThousands } from "../../common/text";
import type { SheetTable } from "../../sheet/table";
import { groupedByKind } from "../belongings";
import { priceText } from "../items";
import { isFilledEmotion, titleText } from "../sheet";
import type { SheetContent, SheetTitle } from "../sheet";
import { acquiredTitleName, emotionRows, lifePathNames, profileNames } from "../terms";
import type { Totals } from "../totals";

/** 世界干渉LV と経験値 */
export const progressOf = ({ level, exp }: Totals) => ({
  世界干渉LV: level,
  使用した経験値: exp.spent,
  残りの経験値: exp.rest,
  経験値の総計: exp.gained,
});

/** 種族とプロフィールの項目 */
export const profileOf = ({ race, profile }: SheetContent) => [
  { label: "種族", text: race.name },
  { label: "能力値タイプ", text: race.abilityType },
  ...profileNames.map((name) => ({ label: name, text: profile[name] })),
];

/** 所持金の額 */
export const goldOf = ({ gold: { auto, amount } }: SheetContent, { gold }: Totals): string =>
  auto ? gold.total.toLocaleString() : withThousands(amount);

/** 称号の表 */
export function titleTableOf({ mainTitle, subTitle, acquiredTitles }: SheetContent): SheetTable {
  const row = (name: string, title: SheetTitle, level = "") => ({
    name,
    values: [titleText(title), level],
  });
  return {
    columns: ["称号", "取得LV"],
    rows: [
      row("メイン称号", mainTitle),
      row("サブ称号", subTitle),
      ...acquiredTitles.map((title, index) => row(acquiredTitleName(index), title, title.level)),
    ],
  };
}

/** ライフパスの表 */
export const lifePathTableOf = ({ lifePath }: SheetContent): SheetTable => ({
  columns: ["名称", "説明"],
  rows: lifePathNames.map((name) => ({
    name,
    values: [lifePath[name].name, lifePath[name].description],
  })),
});

/** 感情の表。showsBlanks なら、何も書いていない行も残す */
export const emotionTableOf = ({ emotions }: SheetContent, showsBlanks = false): SheetTable => ({
  columns: ["相手", "感情"],
  rows: emotions
    .map((emotion, index) => ({ emotion, name: emotionRows[index]!.number }))
    .filter(({ emotion }) => showsBlanks || isFilledEmotion(emotion))
    .map(({ emotion: { target, feeling }, name }) => ({ name, values: [target, feeling] })),
});

/** コネクションの表 */
export const connectionTableOf = ({ connections }: SheetContent): SheetTable => ({
  columns: ["名前", "関係", "備考"],
  rows: connections.map(({ name, relation, memo }) => ({ values: [name, relation, memo] })),
});

/** 種別ごとの、所持品の表。列はどの表も同じで、価格の列は価格のある所持品が 1 つでもある時だけ付ける */
export function belongingTablesOf({ belongings }: SheetContent) {
  const hasPrices = belongings.some(({ price }) => price !== "");
  return groupedByKind(belongings).map(({ kind, items }) => ({
    kind: kind || "種別なし",
    table: {
      columns: ["名称", "個数", ...(hasPrices ? ["価格"] : []), "効果"],
      rows: items.map(({ name, count, price, effect }) => ({
        values: [name, String(count), ...(hasPrices ? [priceText(price)] : []), effect],
      })),
    } satisfies SheetTable,
  }));
}
