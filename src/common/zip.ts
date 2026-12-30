/** 1 バイトごとの CRC-32 の計算に使う表 */
const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  return crc;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff]!;
  return ~crc >>> 0;
}

/** 0 以上の整数を、下の桁から順に size バイトで書いて並べる */
function numbers(...fields: (readonly [value: number, size: number])[]): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(
    fields.flatMap(([value, size]) =>
      Array.from({ length: size }, (_, place) => (value >>> (8 * place)) & 0xff),
    ),
  );
}

/** ファイルの名前から中身を引くものを、圧縮しない ZIP にする。名前の「/」はフォルダの区切り */
export async function zipOf(files: Readonly<Record<string, BlobPart>>): Promise<Blob> {
  const entries: Uint8Array<ArrayBuffer>[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  const sizeOf = (parts: Uint8Array[]) => parts.reduce((size, { length }) => size + length, 0);

  for (const [path, file] of Object.entries(files)) {
    const name = new TextEncoder().encode(path);
    const content = new Uint8Array(await new Blob([file]).arrayBuffer());
    const about = numbers(
      [20, 2], // 読むのに要る版は 2.0
      [0x0800, 2], // 名前は UTF-8
      [0, 2], // 圧縮しない
      [0, 2], // 0 時 0 分
      [0x0021, 2], // 1980 年 1 月 1 日
      [crc32(content), 4],
      [content.length, 4], // 圧縮した後の大きさ
      [content.length, 4], // 圧縮する前の大きさ
      [name.length, 2],
      [0, 2], // 追加の情報はない
    );
    const place = sizeOf(entries);
    entries.push(numbers([0x04034b50, 4]), about, name, content);
    directory.push(
      numbers([0x02014b50, 4], [20, 2]),
      about,
      // 注釈の長さ、ディスクの番号、内と外の属性、ファイルの始まる位置
      numbers([0, 2], [0, 2], [0, 2], [0, 4], [place, 4]),
      name,
    );
  }

  const count = Object.keys(files).length;
  const end = numbers(
    [0x06054b50, 4],
    [0, 4], // ディスクの番号
    [count, 2], // このディスクのファイルの数
    [count, 2],
    [sizeOf(directory), 4],
    [sizeOf(entries), 4], // 目録の始まる位置
    [0, 2], // 注釈はない
  );
  return new Blob([...entries, ...directory, end]);
}
