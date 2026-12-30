import { countName, entriesOf, innerName, rowName, textIn } from "./entries";
import type { Entries, Entry } from "./entries";
import type { NumberFieldValue } from "./number-field-value";
import { isSame } from "./rows";

/** 形の分からない値を読んで、受け付ける形の値を返す処理。形に合わない値には、初めの値を返す */
export type Reader<T> = (value: unknown) => T;

/** 読んだ値を項目に書けて、項目から読み戻せる Reader */
export interface Field<T> extends Reader<T> {
  /** value を書いた項目を作る。項目の名前は name で始める。空の値からは作らない */
  toEntries(value: T, name: string): Entry[];
  /** name で始まる名前の項目から、この Reader で読む前の値を組み立てる。項目がない所は空の値にする */
  fromEntries(entries: Entries, name: string): unknown;
}

/** value の全部が、read の受け付ける形にそのまま合うか */
export const accepts = <T>(read: Reader<T>, value: unknown): value is T =>
  isSame(read(value), value);

/** field の値を項目から読む */
export const readEntries = <T>(field: Field<T>, entries: Entries): T =>
  field(field.fromEntries(entries, ""));

/** 1 つの項目に書く値の Field を作る。write は項目に書く値、parse は項目の文字から、read で読む前の値を作る */
function single<T>(
  read: Reader<T>,
  write: (value: T) => string | number | boolean,
  parse: (text: string) => unknown,
): Field<T> {
  return Object.assign((value: unknown) => read(value), {
    toEntries: (value: T, name: string) => entriesOf(name, write(value)),
    fromEntries: (entries: Entries, name: string) => parse(textIn(entries, name)),
  });
}

const same = <T>(value: T): T => value;
const numberFrom = (text: string) => (text === "" ? "" : Number(text));
const joined = (words: readonly string[]) => words.join(",");
const wordsFrom = (text: string) => (text === "" ? [] : text.split(","));

/** 文字列を読む処理を作る */
export function text(initial = ""): Field<string> {
  return single((value) => (typeof value === "string" ? value : initial), same, same);
}

/** 真偽の値を読む処理を作る */
export function flag(initial: boolean): Field<boolean> {
  return single(
    (value) => (typeof value === "boolean" ? value : initial),
    same,
    (text) => text === "1",
  );
}

/** undefined はそのまま返して、ほかの値は read で読む処理を作る */
export function optional<T>(read: Reader<T>): Reader<T | undefined> {
  return (value) => (value === undefined ? undefined : read(value));
}

/** 有限の数を読む処理を作る */
export function number(initial: number): Field<number> {
  return single((value) => (Number.isFinite(value) ? (value as number) : initial), same, numberFrom);
}

/** 数値の入力欄の値を読む処理を作る */
export function numberField(initial: NumberFieldValue = ""): Field<NumberFieldValue> {
  return single(
    (value) => (value === "" || Number.isFinite(value) ? (value as NumberFieldValue) : initial),
    same,
    numberFrom,
  );
}

/** choices のどれかを読む処理を作る */
export function oneOf<const T extends string>(
  choices: readonly T[],
  initial: NoInfer<T>,
): Field<T> {
  return single((value) => choices.find((choice) => choice === value) ?? initial, same, same);
}

/** 配列から、「,」のない空でない文字列だけを読む処理を作る。初めの値は空の配列 */
export function words(): Field<string[]> {
  const isWord = (item: unknown): item is string =>
    typeof item === "string" && item !== "" && !item.includes(",");
  return single((value) => (Array.isArray(value) ? value.filter(isWord) : []), joined, wordsFrom);
}

/**
 * 配列から、choices にあるものだけを重ならないように limit 個まで読む処理を作る。初めの値は空の配列。
 * choices は、「,」のない空でない文字列
 */
export function someOf<const T extends string>(choices: readonly T[], limit: number): Field<T[]> {
  const isChoice = (word: string): word is T => (choices as readonly string[]).includes(word);
  return adjusted(words(), (items) => [...new Set(items)].filter(isChoice).slice(0, limit));
}

/** 配列の中身を field で 1 つずつ読む処理を作る。initial は初めの値を作る */
export function listOf<T>(field: Field<T>, initial: () => T[] = () => []): Field<T[]> {
  const read = (value: unknown) =>
    Array.isArray(value) ? value.map((item) => field(item)) : initial();
  return Object.assign(read, {
    toEntries: (values: T[], name: string): Entry[] => [
      ...entriesOf(countName(name), values.length),
      ...values.flatMap((value, index) => field.toEntries(value, rowName(name, index))),
    ],
    fromEntries: (entries: Entries, name: string) =>
      Array.from({ length: Number(textIn(entries, countName(name))) }, (_, index) =>
        field.fromEntries(entries, rowName(name, index)),
      ),
  });
}

/** 1 個以上の配列の中身を field で 1 つずつ読む処理を作る。初めの値は、field の初めの値 1 つの配列 */
export function filledListOf<T>(field: Field<T>): Field<T[]> {
  return adjusted(listOf(field), (values) => (values.length > 0 ? values : [field(undefined)]));
}

/** ちょうど count 個の配列を読む処理を作る。中身は field で 1 つずつ読み、ない分は field の初めの値にする */
export function fixedListOf<T>(field: Field<T>, count: number): Field<T[]> {
  return adjusted(listOf(field), (values) =>
    Array.from({ length: count }, (_, index) => values[index] ?? field(undefined)),
  );
}

/** field で読んだ値を adjust で直して返す処理を作る */
export function adjusted<T, U extends T>(field: Field<T>, adjust: (value: T) => U): Field<U> {
  return Object.assign((value: unknown) => adjust(field(value)), {
    toEntries: field.toEntries,
    fromEntries: field.fromEntries,
  });
}

/** field で読んだ配列の、先頭から limit 個までを読む処理を作る */
export function atMost<T>(limit: number, field: Field<T[]>): Field<T[]> {
  return adjusted(field, (values) => values.slice(0, limit));
}

type EntryNames<T> = { readonly [K in keyof T]?: string };

/**
 * 欄ごとの処理 readers で、決まった欄だけを持つオブジェクトを読む処理を作る。読んだ値が undefined の欄は持たせない。
 * entryNames は、項目に書く時に欄の名前の代わりに使う名前。空なら、外の名前のまま書く
 */
export function fields<T extends object>(
  readers: { [K in keyof T]: Field<T[K]> },
  entryNames?: EntryNames<NoInfer<T>>,
): Field<T>;
export function fields<T extends object>(readers: { [K in keyof T]: Reader<T[K]> }): Reader<T>;
export function fields<T extends object>(
  readers: { [K in keyof T]: Reader<T[K]> },
  entryNames: EntryNames<T> = {},
): Field<T> {
  type Key = keyof T & string;
  const members = (Object.keys(readers) as Key[]).map((key) => ({
    key,
    field: readers[key] as Field<unknown>,
    entryName: entryNames[key] ?? key,
  }));
  return Object.assign(
    (value: unknown) => {
      const source = (typeof value === "object" && value ? value : {}) as Record<string, unknown>;
      const values = members.map(({ key, field }) => [key, field(source[key])] as const);
      return Object.fromEntries(values.filter(([, item]) => item !== undefined)) as T;
    },
    {
      toEntries: (value: T, name: string) =>
        members.flatMap(({ key, field, entryName }) =>
          field.toEntries(value[key], innerName(name, entryName)),
        ),
      fromEntries: (entries: Entries, name: string) =>
        Object.fromEntries(
          members.map(({ key, field, entryName }) => [
            key,
            field.fromEntries(entries, innerName(name, entryName)),
          ]),
        ),
    },
  );
}
