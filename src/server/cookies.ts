/** 要求に付いた Cookie の値。なければ undefined */
export function cookieOf(request: Request, name: string): string | undefined {
  const pairs = (request.headers.get("cookie") ?? "").split("; ").map((pair) => pair.split("="));
  return pairs.find(([key]) => key === name)?.[1];
}

/**
 * Set-Cookie の値を作る。seconds は残す秒数で、0 なら消す。
 * 同じサイトのページからの要求と、ほかのサイトのリンクで開いた時に付く
 */
export function cookie(name: string, value: string, seconds: number): string {
  return `${name}=${value}; Max-Age=${seconds}; Path=/; Secure; SameSite=Lax`;
}

/** 画面のコードから読めない Set-Cookie の値を作る。引数は cookie と同じ */
export function hiddenCookie(name: string, value: string, seconds: number): string {
  return `${cookie(name, value, seconds)}; HttpOnly`;
}

/** headers に Set-Cookie の値を足す */
export function addCookies(headers: Headers, values: Iterable<string>) {
  for (const value of values) headers.append("set-cookie", value);
}
