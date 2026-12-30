import { gunzipSync } from "node:zlib";
import { vi } from "vitest";
import type { EditedSheet, SheetRequest } from "../src/sheet/api";

/** サーバーへの要求を集めて、「操作 先」から引いた返事を返す。返事を決めていない要求は 204 を返す */
export function answerRequests(answers: Record<string, () => Response>) {
  const requests: { to: string; body: unknown }[] = [];
  vi.spyOn(window, "fetch").mockImplementation(async (path, options) => {
    const to = `${options!.method} ${path}`;
    const { body } = options!;
    requests.push({ to, body: typeof body === "string" ? JSON.parse(body) : undefined });
    return answers[to]?.() ?? new Response(null, { status: 204 });
  });
  return requests;
}

/** 保存の要求で送ったもの。中身は縮める前に戻す */
export function sentSheetOf(options: RequestInit | undefined): EditedSheet & { image?: string } {
  const { zippedContent, ...rest } = JSON.parse(options!.body as string) as SheetRequest;
  return {
    content: JSON.parse(gunzipSync(Uint8Array.fromHex(zippedContent)).toString()),
    ...rest,
  };
}

/** location.assign で移る先を集める。jsdom は画面を移れないので、記録だけをする */
export function watchMoves(): string[] {
  const moves: string[] = [];
  vi.stubGlobal("location", {
    ...window.location,
    assign: (url: string) => void moves.push(url),
  });
  return moves;
}
