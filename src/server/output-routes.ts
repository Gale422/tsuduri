import { sheetUrl } from "../common/address";
import { sheetJsonOf } from "../sheet/output";
import { paletteTextOf } from "../sheet/palette";
import { isRestricted } from "../sheet/visibility";
import type { Call } from "./call";
import { imageUrlOf } from "./image-routes";
import { restricted } from "./sheet-routes";
import { shownSheetOf } from "./shown-sheet";
import type { ShownSheet } from "./shown-sheet";

/** アドレスが指す、要求を送った人に全部の値を見せるシート。見せない値があれば断る */
async function outputSheetOf(call: Call): Promise<ShownSheet> {
  const sheet = await shownSheetOf(call);
  if (isRestricted(sheet.visibility.secrecy, sheet.asAuthor)) throw restricted();
  return sheet;
}

/** シートの出力の JSON を返す。アドレスの「?log=」は出す版 */
export async function openJson(call: Call): Promise<Response> {
  const { key, game, imageId, ...sheet } = await outputSheetOf(call);
  const absolute = (path: string) => new URL(path, call.url).href;
  return Response.json({
    ...sheetJsonOf(game, { ...sheet, game: key.game }),
    sheetURL: absolute(sheetUrl(key.game, key.id)),
    ...(imageId && { imageURL: absolute(imageUrlOf(imageId)) }),
  });
}

/** シートのチャットパレットの文を返す。アドレスの「?log=」は出す版で、「propertiesall=1」なら変数を全部付ける */
export async function openPalette(call: Call): Promise<Response> {
  const { game, content } = await outputSheetOf(call);
  const outputsAllVariables =
    content.unit.outputsAllVariables || call.url.searchParams.get("propertiesall") === "1";
  return new Response(
    paletteTextOf({ ...content.unit, outputsAllVariables }, game.calculate(content)),
  );
}
