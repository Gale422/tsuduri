import type { Rounding } from "./expression";

/**
 * ゲーム 1 つ。game は略した名前、gameName は名前、rights は権利表記、diceBot はダイスボットの ID。
 * initiative は、コマのステータスのうち、行動順を決めるものの名前。
 * rounding は、シートに書いた式の割り算の端数を直す処理
 */
export interface GameInfo {
  readonly game: string;
  readonly gameName: string;
  readonly rights: string;
  readonly diceBot: string;
  readonly initiative: string;
  readonly rounding: Rounding;
}
