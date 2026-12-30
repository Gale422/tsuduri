const alphanumerics = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** 推し量れない、length 文字の文字列を作る。使う文字は letters から選び、初めの値は英数字 */
export function randomLetters(length: number, letters = alphanumerics): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => letters[byte % letters.length]).join("");
}
