/** Windows のファイルの名前に使えない文字を「_」にした、ファイルの名前。空なら「無題」 */
export const fileNameOf = (text: string): string => text.replace(/[\\/:*?"<>|]/g, "_") || "無題";

/** 中身を name のファイルとしてダウンロードする */
export function saveFile(name: string, content: BlobPart) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content]));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}
