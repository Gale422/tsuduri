import vue from "@vitejs/plugin-vue";
import { build } from "vite";
import type { Plugin, Rolldown } from "vite";
import type { License } from "../src/common/license.ts";
import { completeLicenses } from "./licenses.ts";

const query = "?single-html";
const licenseFile = "licenses.json";

/** entry のプログラムと、そこから読み込むものを、使用許諾の付いた 1 つの HTML にまとめる */
async function singleHtmlOf(entry: string): Promise<string> {
  const { output } = (await build({
    configFile: false,
    logLevel: "warn",
    publicDir: false,
    plugins: [vue(), completeLicenses(licenseFile)],
    build: {
      write: false,
      target: "esnext",
      cssCodeSplit: false,
      assetsInlineLimit: Infinity,
      license: { fileName: licenseFile },
      rolldownOptions: { input: entry, output: { codeSplitting: false } },
    },
  })) as Rolldown.RolldownOutput;
  const textOf = (extension: string) => {
    const file = output.find(({ fileName }) => fileName.endsWith(extension))!;
    return file.type === "chunk" ? file.code : String(file.source);
  };
  const licenses = JSON.parse(textOf(".json")) as License[];
  const licenseText = licenses
    .map(({ name, version = "", text }) => `${name} ${version}\n\n${text}`)
    .join("\n\n----------\n\n");

  // 中の文字で、HTML の要素と注釈が途中で終わらないようにする
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title></title>
<!--
${licenseText.replaceAll("-->", "-- >")}
-->
<style>${textOf(".css").replaceAll("</style", "<\\/style")}</style>
</head>
<body>
<div id="app"></div>
<script type="module">${textOf(".js").replaceAll("</script", "<\\/script").replaceAll("<!--", "\\x3c!--")}</script>
</body>
</html>
`;
}

/** 末尾が「?single-html」の読み込みを、そのプログラムを動かす、ほかのファイルの要らない HTML の文字列にする */
export const singleHtml = (): Plugin => ({
  name: "single-html",
  enforce: "pre",
  async load(id) {
    if (!id.endsWith(query)) return;
    const html = await singleHtmlOf(id.slice(0, -query.length));
    return `export default ${JSON.stringify(html)};`;
  },
});
