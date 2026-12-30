import { digest } from "../common/digest";
import { zipOf } from "../common/zip";
import { amountsOf } from "./piece";
import type { Piece } from "./piece";
import type { UnitStatus } from "./unit";

/** 文字を、XML の中身と属性の値に書ける形にする */
const escaped = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);

/** ユドナリウムのデータの要素。content は XML で、attributes は名前のほかの属性 */
const data = (name: string, content: string, attributes = "") =>
  `<data name="${escaped(name)}"${attributes}>${content}</data>`;

/** 名前と、文字の値の要素 */
const textData = ({ label, value }: UnitStatus) => data(label, escaped(value));

/** ステータスの要素。「数/数」の値は、今の値と最大値を持つ増減できる値にする */
function statusData(status: UnitStatus): string {
  const { value, max } = amountsOf(status.value) ?? {};
  return max === undefined
    ? textData(status)
    : data(status.label, `${max}`, ` type="numberResource" currentValue="${value}"`);
}

/** コマをユドナリウムの XML にする。imageHash は画像の中身の SHA-256 で、画像がなければ空の文字列 */
export function udonariumXml(piece: Piece, diceBot: string, imageHash: string): string {
  const { name, url, introduction, colors, statuses, variables, palette } = piece;
  const image = data("imageIdentifier", imageHash, ' type="image"');
  const about = [
    ...introduction.items.map(textData),
    data("説明", escaped(introduction.note), ' type="note"'),
    data("URL", escaped(url)),
  ];
  const detail = [
    data("リソース", statuses.map(statusData).join("")),
    data("情報", about.join("")),
    variables.length > 0 ? data("変数", variables.map(textData).join("")) : "",
  ];
  const colorCodes = colors.map((color, index) => ` chatColorCode.${index}="${color}"`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<character location.name="table" location.x="0" location.y="0" posZ="0" rotate="0" roll="0"${colorCodes}>
<data name="character">
${data("image", image)}
${data("common", data("name", escaped(name)) + data("size", "1"))}
${data("detail", detail.join(""))}
</data>
<chat-palette dicebot="${diceBot}" paletteColor="${colors[0] ?? ""}">${escaped(palette)}</chat-palette>
</character>
`;
}

/** コマを、ユドナリウムの盤面に置ける ZIP にする。name は中のフォルダとファイルの名前 */
export async function udonariumZipOf(
  name: string,
  piece: Piece,
  diceBot: string,
  image?: Blob,
): Promise<Blob> {
  return zipOf({
    ...(image && { [`${name}/image.${image.type.replace("image/", "")}`]: image }),
    [`${name}/${name}.xml`]: udonariumXml(piece, diceBot, image ? await digest(image) : ""),
  });
}
