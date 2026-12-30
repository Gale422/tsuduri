import { accepts } from "../common/reader";
import type { Reader } from "../common/reader";
import type { Call } from "./call";
import { Refusal } from "./refusal";

/** 決めた形に合わない要求を断る例外を作る */
export const misshapen = () => new Refusal(400, "届いたデータの形が正しくありません。");

/** parsing の値。読めないか、read の受け付ける形にそのまま合わなければ断る */
export async function shapedBy<T>(read: Reader<T>, parsing: Promise<unknown>): Promise<T> {
  const value = await parsing.catch(() => undefined);
  if (!accepts(read, value)) throw misshapen();
  return value;
}

/** 要求で届いた JSON。read の受け付ける形にそのまま合わなければ断る */
export const bodyOf = <T>({ request }: Call, read: Reader<T>): Promise<T> =>
  shapedBy(read, request.json());
