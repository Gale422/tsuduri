/** 文字列を gzip で縮めて、16 進の文字にする */
export async function gzip(text: string): Promise<string> {
  const zipped = new Response(text).body!.pipeThrough(new CompressionStream("gzip"));
  return (await new Response(zipped).bytes()).toHex();
}
