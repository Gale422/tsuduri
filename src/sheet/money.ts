import { fields, flag, text } from "../common/reader";
import { withThousands } from "../common/text";

/** 所持金の欄。auto なら計算した額が所持金になり、手で書いた額の amount は使わない。amount は数でない文字も書ける */
export interface Money {
  auto: boolean;
  amount: string;
}

/** 所持金の欄を読む。初めの値は auto */
export const readMoney = fields<Money>({ auto: flag(true), amount: text() }, { amount: "" });

/** 所持金の額を、3 桁ごとに「,」で区切ったもの。total は計算した額 */
export const moneyText = ({ auto, amount }: Money, total: number): string =>
  auto ? total.toLocaleString() : withThousands(amount);
