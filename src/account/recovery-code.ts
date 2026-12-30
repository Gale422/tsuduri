/** 復旧用の番号を、4 文字ずつ「-」で区切る */
export const spacedCode = (code: string): string => code.match(/.{1,4}/g)?.join("-") ?? "";

/** 利用者が書いた復旧用の番号から、半角の英数字だけを大文字で取り出す */
export const tidiedCode = (text: string): string => text.toUpperCase().replace(/[^0-9A-Z]/g, "");
