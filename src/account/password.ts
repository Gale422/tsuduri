import { passwordKeyBytes, saltBytes } from "./api";
import type { NewPassword } from "./api";

const iterations = 600_000;

/** パスワードの文字数の下限 */
export const passwordMinimum = 15;

/** 文字数が下限に届くパスワードか */
export const isLongPassword = (password: string): boolean =>
  [...password.normalize("NFC")].length >= passwordMinimum;

/** パスワードと 16 進の文字のソルトから、16 進の文字の値を計算する */
export async function passwordKeyOf(password: string, salt: string): Promise<string> {
  // 同じ文字を端末ごとに違う形で送っても、同じ値になるようにする
  const bytes = new TextEncoder().encode(password.normalize("NFC"));
  const material = await crypto.subtle.importKey("raw", bytes, "PBKDF2", false, ["deriveBits"]);
  const derivation = {
    name: "PBKDF2",
    hash: "SHA-256",
    salt: Uint8Array.fromHex(salt),
    iterations,
  };
  return new Uint8Array(await crypto.subtle.deriveBits(derivation, material, passwordKeyBytes * 8)).toHex();
}

/** 新しいパスワードを照合するものを、新しいソルトで作る */
export async function newPasswordOf(password: string): Promise<NewPassword> {
  const salt = crypto.getRandomValues(new Uint8Array(saltBytes)).toHex();
  return { salt, passwordKey: await passwordKeyOf(password, salt) };
}
