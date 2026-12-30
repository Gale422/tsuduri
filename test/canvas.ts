import { vi } from "vitest";

/**
 * jsdom にない canvas の代わりを置く。1 画素が pixelBytes バイトの絵を書き出す。
 * writable は書き出せる MIME の型で、ほかの型は PNG になる
 */
export function replaceCanvas({ pixelBytes = 0.1, writable = ["image/webp", "image/jpeg"] } = {}) {
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(function (
    this: HTMLCanvasElement,
    type = "",
  ) {
    const bytes = Math.ceil((this.width * this.height * pixelBytes) / 3) * 3;
    return `data:${writable.includes(type) ? type : "image/png"};base64,${"A".repeat((bytes / 3) * 4)}`;
  });
  return { drawImage };
}

/** 画像の元の大きさを width と height にする */
export function setNaturalSize(image: HTMLImageElement, width: number, height: number) {
  Object.defineProperties(image, { naturalWidth: { value: width }, naturalHeight: { value: height } });
}
