import { japanSecond } from "../common/date";

/**
 * 保存したシートの版。savedAt は保存した日時の、1970 年 1 月 1 日の 0 時（協定世界時）からの秒数。
 * 付けていない名前は空の文字列
 */
export interface Version {
  savedAt: number;
  name: string;
}

/** 版の名前の文字数の上限 */
export const versionNameLimit = 100;

/** 版に付けられる名前か。空の文字列も含む */
export const isVersionName = (name: string): boolean => [...name].length <= versionNameLimit;

/** savedAt に保存した版を指す、アドレスの「?」からの部分。形は「?log=年-月-日-時-分-秒」 */
export const versionSearch = (savedAt: number): string =>
  `?log=${japanSecond(savedAt).replace(/[ :]/g, "-")}`;

/** 「年-月-日-時-分-秒」が表す保存した日時。どの日時の形でもなければ undefined */
export function savedAtOf(log: string): number | undefined {
  const [date, time] = [log.slice(0, 10), log.slice(11).replaceAll("-", ":")];
  const seconds = Date.parse(`${date}T${time}+09:00`) / 1000;
  return Number.isInteger(seconds) && versionSearch(seconds) === `?log=${log}` ? seconds : undefined;
}
