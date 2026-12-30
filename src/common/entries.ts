/** 名前と文字の組。文字は、HTML の文字参照で書いて、改行を「<br>」にしたもの */
export type Entry = readonly [name: string, text: string];

/** 名前から文字を引く、項目の集まり。文字でない値の項目は、ない項目とみなす */
export type Entries = Readonly<Record<string, unknown>>;

/** 項目に書ける値。並んだものと、名前の付いた値の入れ子もある */
export type EntryValue =
  | string
  | number
  | boolean
  | undefined
  | EntryValue[]
  | { readonly [name: string]: EntryValue };

const references: Readonly<Record<string, string>> = {
  "&": "&amp;",
  '"': "&quot;",
  "<": "&lt;",
  ">": "&gt;",
  "\n": "&lt;br&gt;",
};
const characters = new Map(Object.entries(references).map(([letter, code]) => [code, letter]));

/** 文字を、項目に書く形にする */
export const encoded = (text: string): string =>
  text.replace(/[&"<>\n]/g, (letter) => references[letter]!);

/** 項目に書いた文字を、元の文字に戻す */
export const decoded = (text: string): string =>
  text.replace(/&lt;br&gt;|&(?:amp|quot|lt|gt);/g, (code) => characters.get(code)!);

/** 中にあるものの名前の頭を大文字にして、外の名前の後につなぐ。どちらかが空なら、もう一方のまま */
export const innerName = (outer: string, inner: string): string =>
  outer === "" ? inner : outer + inner.charAt(0).toUpperCase() + inner.slice(1);

/** 並んだものの、index 番目の名前。index は 0 から数える */
export const rowName = (name: string, index: number): string => `${name}${index + 1}`;

/** 並んだものの数を書く項目の名前 */
export const countName = (name: string): string => `${name}Num`;

/** name の値 value を書いた項目を作る。真は「1」にし、偽と空の文字列と undefined からは作らない */
export function entriesOf(name: string, value: EntryValue): Entry[] {
  if (value === undefined || value === false || value === "") return [];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => entriesOf(rowName(name, index), item));
  }
  if (typeof value === "object") {
    return Object.entries(value).flatMap(([inner, item]) => entriesOf(innerName(name, inner), item));
  }
  return [[name, value === true ? "1" : encoded(String(value))]];
}

/** name の項目に書いた、元の文字。項目がなければ空の文字列 */
export function textIn(entries: Entries, name: string): string {
  const text = entries[name];
  return typeof text === "string" ? decoded(text) : "";
}
