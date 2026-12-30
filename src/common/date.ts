/** 日本時間と協定世界時の差の秒数 */
const offset = 9 * 60 * 60;

/** 1970 年 1 月 1 日の 0 時（協定世界時）からの秒数を、日本時間の「年-月-日 時:分:秒」にする */
export function japanSecond(seconds: number): string {
  return new Date((seconds + offset) * 1000).toISOString().slice(0, 19).replace("T", " ");
}

/** 1970 年 1 月 1 日の 0 時（協定世界時）からの秒数を、日本時間の「年-月-日 時:分」にする */
export const japanTime = (seconds: number): string => japanSecond(seconds).slice(0, 16);
