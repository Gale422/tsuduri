import { readFileSync } from "node:fs";
import type { Plugin } from "vite";
import type { License } from "../src/common/license.ts";

const read = (path: string) => readFileSync(path, "utf8").trim();

/** node_modules の部品の使用許諾。file は使用許諾のファイルの名前で、end があればその前までを使う */
function licenseOf(name: string, file: string, end?: string): License {
  const { version } = JSON.parse(read(`node_modules/${name}/package.json`)) as { version: string };
  const [text = ""] = read(`node_modules/${name}/${file}`).split(end ?? /$/);
  return { name, version, text: text.trim() };
}

/** 組み立てたファイルに入るのに、Vite の build.license が集めないもの。補助のプログラムと文字の表 */
const uncollected = (): License[] => [
  licenseOf("vite", "LICENSE.md", "# Licenses of bundled dependencies"),
  licenseOf("rolldown", "LICENSE"),
  licenseOf("@vitejs/plugin-vue", "LICENSE"),
  { name: "Unicode Character Database", text: read("build/unicode-license-v3.txt") },
];

/**
 * Vite の build.license が fileName に書き出す JSON の配列に、集めないものの使用許諾を足す。
 * 書き出されていないか、原文のない部品があれば、組み立てを止める。開発用のサーバーでは、集めないものだけを返す
 */
export function completeLicenses(fileName: string): Plugin {
  return {
    name: "complete-licenses",
    applyToEnvironment: ({ name }) => name === "client",
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const file = bundle[fileName];
        if (file?.type !== "asset") this.error(`${fileName} が書き出されていません`);
        const collected = JSON.parse(String(file.source)) as Partial<License>[];
        const licenses = [...collected, ...uncollected()];
        const missing = licenses.filter(({ text }) => !text).map(({ name }) => name);
        if (missing.length > 0) this.error(`使用許諾の原文がない部品: ${missing.join("、")}`);
        file.source = JSON.stringify(licenses.map(({ name, version, text }) => ({ name, version, text })));
      },
    },
    configureServer({ middlewares }) {
      middlewares.use(`/${fileName}`, (_, response) => {
        response.setHeader("content-type", "application/json");
        response.end(JSON.stringify(uncollected()));
      });
    },
  };
}
