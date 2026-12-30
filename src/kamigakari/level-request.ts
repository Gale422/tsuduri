import { confirmRemoval } from "../components/removal";
import { changeLevel, levelOf } from "./sheet";
import type { SheetContent } from "./sheet";
import { hasFilledTalent } from "./talents";
import { creationGoldOf, isLevel, maxLevel } from "./terms";

/** level が世界干渉LV に使える数かを返す。使えない数なら理由を出す */
function checkLevel(level: number): boolean {
  if (isLevel(level)) return true;
  alert(
    level > maxLevel
      ? `世界干渉LVを${maxLevel + 1}以上にはできません`
      : "世界干渉LVを0以下にはできません",
  );
  return false;
}

/** 世界干渉LV を level に下げると、値の入ったレベルアップの記録かタレントの枠が消えるか */
function losesValues(sheet: SheetContent, level: number): boolean {
  const growths = sheet.growths.slice(level - 1);
  const frames = sheet.talentFrames.filter((frame) => frame.level > level);
  return (
    growths.some((names) => names.length > 0) ||
    frames.some(({ talents }) => hasFilledTalent(talents))
  );
}

/**
 * 世界干渉LV を level にする。使えない数なら理由を出して断り、値が消える時は確認する。
 * level にしたかを返す
 */
export function requestLevel(sheet: SheetContent, level: number): boolean {
  if (!checkLevel(level) || (losesValues(sheet, level) && !confirmRemoval())) return false;
  changeLevel(sheet, level);
  return true;
}

/**
 * 作成時の世界干渉LV を level にして、所持金をその LV で作る時の額にする。
 * 世界干渉LV は、作成時より高くなければ level にし、高ければ level より低い時だけ level まで上げる。
 * 使えない数なら理由を出して断り、値が消える時は確認する
 */
export function requestCreationLevel(sheet: SheetContent, level: number) {
  const { regulation } = sheet;
  const current = levelOf(sheet);
  const next = current <= regulation.level ? level : Math.max(current, level);
  if (!checkLevel(level) || !requestLevel(sheet, next)) return;
  regulation.level = level;
  regulation.gold = creationGoldOf(level);
}
