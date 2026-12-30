import { expect, it } from "vitest";
import { zipOf } from "../../src/common/zip";
import { filesInZip } from "../zip-files";

it("日本語の名前とフォルダと空のファイルを、中身のまま ZIP に入れる", async () => {
  const image = Array.from({ length: 1000 }, (_, index) => index % 256);
  const zip = await zipOf({
    "名/絵.webp": new Blob([Uint8Array.from(image)]),
    "名/表.xml": "<甲/>",
    空: "",
  });
  const files = Object.entries(filesInZip(new Uint8Array(await zip.arrayBuffer())));
  expect(files.map(([name, content]) => [name, [...content]])).toEqual([
    ["名/絵.webp", image],
    ["名/表.xml", [...new TextEncoder().encode("<甲/>")]],
    ["空", []],
  ]);
});
