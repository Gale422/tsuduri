import { gunzipSync } from "node:zlib";

/**
 * gzip で縮めて 16 進の文字にした文字列を戻す。戻した文字列が UTF-8 で limit バイトを超えれば undefined を返す。
 * 16 進の文字か gzip の形でなければ例外を投げる
 */
export function gunzip(zipped: string, limit?: number): string | undefined {
  try {
    // DecompressionStream は、途中で読むのをやめても最後まで展開する
    const bytes = gunzipSync(Uint8Array.fromHex(zipped), { maxOutputLength: limit });
    return new TextDecoder().decode(bytes);
  } catch (error) {
    if ((error as { code?: string }).code === "ERR_BUFFER_TOO_LARGE") return undefined;
    throw error;
  }
}
