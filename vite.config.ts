import { cloudflare } from "@cloudflare/vite-plugin";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";
import { completeLicenses } from "./build/licenses.ts";
import { singleHtml } from "./build/single-html.ts";
import { games } from "./src/games.ts";

const licenseFile = "licenses.json";

/** Workers の処理に通すアドレス。閲覧画面とデータの要求だけを通す */
const runWorkerFirst = [
  "/api/*",
  ...games.flatMap(({ game }) => [
    `/${game}/*`,
    `!/${game}/`,
    `!/${game}/new`,
    `!/${game}/help`,
    `!/${game}/*/edit`,
    `!/${game}/*/copy`,
  ]),
];

export default defineConfig({
  plugins: [
    vue(),
    cloudflare({
      // cloudflare.config.ts で一覧を読み込むと、開発用のサーバーが一覧のファイルを画面に渡さなくなる
      config: ({ worker, ...rest }) => ({
        ...rest,
        worker: { ...worker, assets: { ...worker.assets, runWorkerFirst } },
      }),
    }),
    completeLicenses(licenseFile),
    singleHtml(),
  ],
  // 古い書き方への変換をしない。light-dark() は変換すると、スクリプトで切り替える color-scheme に従わなくなる
  build: { target: "esnext" },
  environments: {
    client: {
      build: {
        license: { fileName: licenseFile },
        rolldownOptions: { output: { postBanner: "/*! ライセンス: /licenses */" } },
      },
    },
  },
});
