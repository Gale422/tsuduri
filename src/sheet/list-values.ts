import { shortened, wordsWithin } from "../common/text";
import type { CommonContent } from "./content";
import { plainText } from "./formatting";
import { fullNameOf } from "./list";
import type { CommonListValues } from "./list";
import { tagsIn } from "./tags";

/** 1 行の文字の欄を、書式の記号を除いて limit 文字で切ったもの */
export const listText = (text: string, limit: number) => shortened(plainText(text), limit);

const nameLimit = 108;

/**
 * どのゲームのシートの中身も持つ項目から決まる、一覧の行の値。
 * 名前とつないだ二つ名が長すぎれば、二つ名は空にする
 */
export function commonListValuesOf(content: CommonContent): CommonListValues {
  const name = plainText(content.name);
  const epithet = plainText(content.epithet);
  const tooLong = name !== "" && fullNameOf({ name, epithet }).length > nameLimit;
  return {
    name: shortened(name, nameLimit),
    epithet: tooLong ? "" : shortened(epithet, nameLimit),
    tags: tagsIn(wordsWithin(content.tags.trim(), 200)),
  };
}
