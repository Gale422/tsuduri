import { fields, number } from "../common/reader";

/** シートの装飾設定。色相は度、ほかの色の値は % */
export interface SheetDesign {
  mainHue: number;
  mainSaturation: number;
  mainLightness: number;
  subHue: number;
  subSaturation: number;
}

/** 装飾設定を読む。初めの値は標準の装飾設定 */
export const readDesign = fields<SheetDesign>(
  {
    mainHue: number(214),
    mainSaturation: number(48),
    mainLightness: number(30),
    subHue: number(214),
    subSaturation: number(18),
  },
  {
    mainHue: "headBgH",
    mainSaturation: "headBgS",
    mainLightness: "headBgL",
    subHue: "baseBgH",
    subSaturation: "baseBgS",
  },
);

/** 標準の装飾設定を作る */
export const standardDesign = () => readDesign(undefined);

/** 装飾設定を表す CSS の変数 */
export const designVariables = (design: SheetDesign): Record<string, string> => ({
  "--main-h": String(design.mainHue),
  "--main-s": `${design.mainSaturation}%`,
  "--main-l": `${design.mainLightness}%`,
  "--sub-h": String(design.subHue),
  "--sub-s": `${design.subSaturation}%`,
});
