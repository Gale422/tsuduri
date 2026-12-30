import { japanTime } from "../common/date";
import type { ViewOpening } from "./api";
import type { CommonContent } from "./content";
import { plainText } from "./formatting";
import { fullNameOf } from "./list";

/** ページの題名にする、キャラクター名か、なければ二つ名 */
export const titleNameOf = ({ name, epithet }: CommonContent): string =>
  plainText(name) || fullNameOf({ epithet: plainText(epithet) });

/** 閲覧画面の題名 */
export function viewTitleOf({ content, version, isPast }: ViewOpening): string {
  if (!version) return "非公開データ";
  const name = titleNameOf(content);
  return isPast ? `${name} 【${version.name || japanTime(version.savedAt)}】` : name;
}
