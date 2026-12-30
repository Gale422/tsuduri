import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import vue from "@vitejs/plugin-vue";
import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { singleHtml } from "./build/single-html.ts";

/** 静的なファイルの配信の代わりに、画面の HTML を返す */
const pageHtml = () =>
  new Response(readFileSync("index.html"), { headers: { "content-type": "text/html" } });

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [vue()],
        test: {
          name: "画面",
          include: ["test/**/*.test.ts"],
          exclude: ["test/server/**"],
          environment: "jsdom",
          setupFiles: "test/setup.ts",
          restoreMocks: true,
          // 入力画面を丸ごと操作するテストは、全部のファイルを同時に動かすと、既定の 5 秒を越えることがある
          testTimeout: 30_000,
        },
      },
      {
        plugins: [
          cloudflareTest({ config: true, miniflare: { serviceBindings: { ASSETS: pageHtml } } }),
          singleHtml(),
        ],
        test: {
          name: "Workers",
          include: ["test/server/**/*.test.ts"],
          setupFiles: "test/server/setup.ts",
          provide: { migrations: await readD1Migrations("migrations") },
          restoreMocks: true,
        },
      },
    ],
  },
});
