/**
 * Workers が受けた要求 1 つ。params はアドレスの道筋の中の、名前を付けた部分。
 * cookies は返事に付ける Set-Cookie の値
 */
export interface Call {
  request: Request;
  env: Env;
  url: URL;
  params: Readonly<Record<string, string | undefined>>;
  cookies: Set<string>;
}

/** 今の日時の秒数 */
export const nowInSeconds = () => Math.floor(Date.now() / 1000);

/** 要求が済んだことだけを伝える、中身のない返事を作る */
export const done = () => new Response(null, { status: 204 });
