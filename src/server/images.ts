import { imageLimits } from "../sheet/image";
import { randomLetters } from "./random";

/** 静止画。type は MIME の型 */
export interface Image {
  type: string;
  content: Uint8Array<ArrayBuffer>;
}

const dataUrl = /^data:(image\/(?:webp|jpeg|png));base64,(.*)$/s;

/** data: の URL が表す画像。容量の上限までの WebP か JPEG か PNG の画像でなければ undefined */
export function imageIn(url: string): Image | undefined {
  const [, type, base64] = dataUrl.exec(url) ?? [];
  if (type === undefined || base64 === undefined) return undefined;
  try {
    const content = Uint8Array.fromBase64(base64);
    return content.length <= imageLimits.bytes ? { type, content } : undefined;
  } catch {
    return undefined;
  }
}

/** 新しい画像の ID を作る */
export const newImageId = (): string => randomLetters(22);

// 画像の中身は、数の配列で受け渡すと変換に時間がかかるので、16 進の文字で受け渡す

/** 画像を id で now に保存する SQL */
export const insertImage = (
  db: D1Database,
  id: string,
  { type, content }: Image,
  now: number,
): D1PreparedStatement =>
  db
    .prepare("insert into images (id, type, content, saved_at) values (?, ?, unhex(?), ?)")
    .bind(id, type, content.toHex(), now);

/** time までに保存した画像のうち、どのシートも使っていないものを消す */
export async function deleteUnusedImages(db: D1Database, time: number) {
  await db
    .prepare(
      `delete from images where saved_at <= ?
       and not exists (select 1 from sheets where image = images.id)`,
    )
    .bind(time)
    .run();
}

/** ID が指す画像。なければ undefined */
export async function findImage(db: D1Database, id: string): Promise<Image | undefined> {
  const image = await db
    .prepare("select type, hex(content) as hex from images where id = ?")
    .bind(id)
    .first<{ type: string; hex: string }>();
  return image ? { type: image.type, content: Uint8Array.fromHex(image.hex) } : undefined;
}
