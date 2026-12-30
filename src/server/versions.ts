import type { Version } from "../sheet/versions";

const minute = 60;
const hour = 60 * minute;
const day = 24 * hour;

/**
 * 保存した順に並ぶ versions のうち、now に新しい版を足す時に間引くもの。
 * 次のどれかに当たる版は残す。
 * 1 日以内の版、名前のある版、次の版まで 60 分以上の版、
 * 次の版まで 15 分以上で、前に残した版から 60 分以上の版
 */
export function versionsToThin(versions: readonly Version[], now: number): Version[] {
  let lastKept = -Infinity;
  return versions.filter(({ savedAt, name }, index) => {
    const untilNext = (versions[index + 1]?.savedAt ?? now) - savedAt;
    const kept =
      now - savedAt <= day ||
      name !== "" ||
      untilNext >= hour ||
      (untilNext >= 15 * minute && savedAt - lastKept >= hour);
    if (kept) lastKept = savedAt;
    return !kept;
  });
}
