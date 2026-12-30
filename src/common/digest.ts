/** 文字列かファイルの中身の SHA-256 を 16 進の文字にしたもの */
export async function digest(data: string | Blob): Promise<string> {
  const bytes = await new Blob([data]).arrayBuffer();
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
}
