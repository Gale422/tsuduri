import { pbkdf2Sync } from "node:crypto";
import { expect, it } from "vitest";
import { isLongPassword, newPasswordOf, passwordKeyOf } from "../../src/account/password";

const salt = "00112233445566778899aabbccddeeff";

it("PBKDF2-HMAC-SHA256 を 60 万回計算した 32 バイトの値にする", async () => {
  const password = "とても長い合言葉を書いておく";
  const expected = pbkdf2Sync(password, Buffer.from(salt, "hex"), 600_000, 32, "sha256");
  expect(await passwordKeyOf(password, salt)).toBe(expected.toString("hex"));
});

it("端末ごとに違う形で送られる同じ文字から、同じ値を計算する", async () => {
  const [composed, decomposed] = ["パスワード", "パスワード".normalize("NFD")];
  expect(decomposed).not.toBe(composed);
  expect(await passwordKeyOf(decomposed, salt)).toBe(await passwordKeyOf(composed, salt));
});

it("新しいパスワードは、毎回違う 16 バイトのソルトで計算する", async () => {
  const [first, second] = await Promise.all([newPasswordOf("合言葉"), newPasswordOf("合言葉")]);
  expect(first.salt).toMatch(/^[0-9a-f]{32}$/);
  expect(first.salt).not.toBe(second.salt);
  expect(first.passwordKey).toBe(await passwordKeyOf("合言葉", first.salt));
});

it.each([
  { password: "", long: false },
  { password: "a".repeat(14), long: false },
  { password: "a".repeat(15), long: true },
  { password: "🎲".repeat(14), long: false },
  { password: "🎲".repeat(15), long: true },
  { password: "ば".repeat(8).normalize("NFD"), long: false },
])("「$password」の長さが足りているかは $long", ({ password, long }) => {
  expect(isLongPassword(password)).toBe(long);
});
