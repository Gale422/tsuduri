import type { InjectionKey } from "vue";

/** 個数の、下限と上限 */
export type Range = readonly [min: number, max: number];

/** 欄の値を見せるかを答える処理。欄の名前がなければ、名前で見せると決まっていない値として答える */
export const disclosureKey: InjectionKey<(field?: string) => boolean> = Symbol();
