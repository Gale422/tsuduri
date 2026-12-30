import { isSame } from "../common/rows";

/** 値の入った行を削除してよいかを利用者に確認する */
export function confirmRemoval(): boolean {
  return confirm("項目に値が入っています。本当に削除しますか？");
}

/** index の行を削除する。blank と中身が違う行は、削除してよいかを確認する */
export function removeRow<T>(rows: T[], index: number, blank: T) {
  if (!isSame(rows[index], blank) && !confirmRemoval()) return;
  rows.splice(index, 1);
}
