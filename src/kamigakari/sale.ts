import { numberOf } from "../common/number-field-value";
import type { NumberFieldValue } from "../common/number-field-value";
import { sum } from "../common/records";
import type { Belonging, Item, SheetContent } from "./sheet";

/** 売れる物の 1 種類 */
export interface Goods {
  name: string;
  kind: string;
  /** 持っている数 */
  held: number;
  /** 決まりどおりの 1 個の売値。決まらなければ空 */
  salePrice: NumberFieldValue;
  /** count 個を手放す。count は 1 から持っている数まで */
  giveUp(count: number): void;
}

/** 1 種類の物の売却。salePrice は 1 個の売値 */
export interface Sale {
  goods: Goods;
  count: number;
  salePrice: number;
}

/** 価格の半額。端数は切り上げる */
const halfOf = (price: NumberFieldValue): NumberFieldValue =>
  price === "" ? "" : Math.ceil(price / 2);

/** 所持品の 1 個の売値 */
function belongingSalePriceOf({ kind, price }: Belonging): NumberFieldValue {
  if (kind === "消耗") return 1;
  return kind === "素材" ? price : halfOf(price);
}

/** 装備品の売値。追加効果の価格も足した価格の半額 */
function itemSalePriceOf({ price, effects }: Item): NumberFieldValue {
  const prices = [price, ...effects.map((effect) => effect.price)];
  return prices.every((each) => each === "") ? "" : halfOf(sum(prices.map(numberOf)));
}

/** items の装備品を、売れる物の一覧にする。手放した装備品は items から除く */
const goodsIn = <T extends Item>(items: T[], kindOf: (item: T) => string): Goods[] =>
  items.map((item) => ({
    name: item.name,
    kind: `装備品（${kindOf(item)}）`,
    held: 1,
    salePrice: itemSalePriceOf(item),
    giveUp: () => items.splice(items.indexOf(item), 1),
  }));

/** シートに名称を書いた所持品と装備品のうち、1 個以上持っているもの */
export const goodsOf = ({ belongings, handItems, armors, accessories }: SheetContent): Goods[] =>
  [
    ...belongings.map((belonging) => ({
      name: belonging.name,
      kind: belonging.kind,
      held: numberOf(belonging.count),
      salePrice: belongingSalePriceOf(belonging),
      giveUp: (count: number) => (belonging.count = numberOf(belonging.count) - count),
    })),
    ...goodsIn(handItems, ({ kind }) => kind),
    ...goodsIn(armors, () => "鎧"),
    ...goodsIn(accessories, () => "装飾"),
  ].filter(({ name, held }) => name !== "" && held >= 1);

/** 売った物を手放して、収支履歴の最後に 1 種類を 1 行で書き足す */
export function sell(sheet: SheetContent, sales: readonly Sale[]) {
  for (const { goods, count, salePrice } of sales) {
    goods.giveUp(count);
    if (/[^\n]$/.test(sheet.transactions)) sheet.transactions += "\n";
    sheet.transactions += `${goods.name} ${count}個売却 ::+${salePrice}*${count}`;
  }
}
