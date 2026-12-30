import type { Call } from "./call";
import { findImage } from "./images";
import { Refusal } from "./refusal";

/** ID が指す画像の、サイトの中の URL。ID がなければ空の文字列 */
export const imageUrlOf = (id: string | null): string => (id === null ? "" : `/api/images/${id}`);

/** アドレスが指す画像を返す */
export async function openImage({ env, params }: Call): Promise<Response> {
  const image = await findImage(env.DB, params.id!);
  if (!image) throw new Refusal(404, "画像が見つかりませんでした。");
  return new Response(image.content, {
    headers: {
      "content-type": image.type,
      // ID が指す画像は変わらないので、ブラウザに残して使い直させる
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
