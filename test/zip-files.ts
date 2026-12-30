import { crc32 } from "node:zlib";

/** 圧縮しない ZIP の目録をたどって、ファイルの名前から中身を引くものを返す。中身が壊れていれば例外を投げる */
export function filesInZip(zip: Uint8Array): Record<string, Uint8Array> {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.length);
  const end = zip.length - 22;
  const count = view.getUint16(end + 10, true);
  let entry = view.getUint32(end + 16, true);
  const files: Record<string, Uint8Array> = {};
  for (let index = 0; index < count; index++) {
    const size = view.getUint32(entry + 24, true);
    const nameSize = view.getUint16(entry + 28, true);
    const file = view.getUint32(entry + 42, true);
    const name = new TextDecoder().decode(zip.subarray(entry + 46, entry + 46 + nameSize));
    const start = file + 30 + view.getUint16(file + 26, true);
    const content = zip.subarray(start, start + size);
    if (crc32(content) !== view.getUint32(file + 14, true)) throw new Error(`${name} が壊れています`);
    files[name] = content;
    entry += 46 + nameSize;
  }
  return files;
}
