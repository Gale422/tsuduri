/** サーバーが要求を断った時の例外。status は HTTP の状態コード、message は画面に出す理由 */
export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** 断った返事に書いてある理由。文字だけの返事ならその全部、JSON なら message。どちらでもなければ undefined */
async function reasonIn(response: Response): Promise<string | undefined> {
  const type = response.headers.get("content-type") ?? "";
  if (type.startsWith("text/plain")) return response.text();
  if (type.startsWith("application/json")) {
    return ((await response.json()) as { message: string }).message;
  }
}

/** url に要求を送る。断られた時と通信に失敗した時は、画面に出す理由を message に持つ例外を投げる */
export async function send(url: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(url, options).catch(() => {
    throw new Error("通信に失敗しました。");
  });
  if (response.ok) return response;
  throw new RequestError(
    response.status,
    (await reasonIn(response)) ?? `サーバーがエラーを返しました（${response.status}）。`,
  );
}

/** サーバーの「/api/」の下の path に、body を JSON にして送る。例外は send と同じ */
export const request = (method: string, path: string, body?: unknown): Promise<Response> =>
  send(`/api/${path}`, { method, body: JSON.stringify(body) });
