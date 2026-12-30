/** 画像の中の四角い範囲。どの値も、画像の左上を 0、右下を 1 とした位置 */
export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** 静止画の、長い辺の上限のピクセル数と、容量の上限のバイト数 */
export interface ImageLimits {
  side: number;
  bytes: number;
}

/** 画質。0 から 1 まで */
const quality = 0.8;

/** canvas の絵を WebP で書いた data: の URL。WebP を書けないブラウザでは type で、それも書けなければ PNG で書く */
function writtenImage(canvas: HTMLCanvasElement, type: string): string {
  const url = canvas.toDataURL("image/webp", quality);
  return url.startsWith("data:image/webp") ? url : canvas.toDataURL(type, quality);
}

/** data: の URL が表す中身のバイト数 */
const bytesOf = (url: string) => ((url.length - url.indexOf(",") - 1) * 3) / 4;

/**
 * 読み込み済みの image の area の範囲を、limits に収まる静止画にした data: の URL を作る。
 * 形式は WebP で、WebP を書けないブラウザでは MIME の型 type のもの
 */
export function shrunkImage(
  image: HTMLImageElement,
  area: Area,
  limits: ImageLimits,
  type: string,
): string {
  const [left, top] = [area.left * image.naturalWidth, area.top * image.naturalHeight];
  const width = Math.max(1, area.right * image.naturalWidth - left);
  const height = Math.max(1, area.bottom * image.naturalHeight - top);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;

  let scale = Math.min(1, limits.side / Math.max(width, height));
  for (;;) {
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    // canvas の大きさを変えると、描き方の設定は元に戻る
    context.imageSmoothingQuality = "high";
    context.drawImage(image, left, top, width, height, 0, 0, canvas.width, canvas.height);
    const url = writtenImage(canvas, type);
    const bytes = bytesOf(url);
    if (bytes <= limits.bytes) return url;
    // 容量は、おおよそ面積に比例する
    scale *= Math.sqrt(limits.bytes / bytes) * 0.95;
  }
}
