import { bindings, defineConfig, triggers } from "cf/config";
import * as entrypoint from "./src/server/index.ts" with { type: "cf-worker" };

/** 公開したサイトのデータベースと設定の値。設定の値は公開の時に Cloudflare に登録する */
const published = {
  DB: bindings.d1({ name: "tsuduri", id: "20422165-895f-4e9c-aac6-57148ac50730" }),
  ADMIN_IDS: bindings.secret(),
  TURNSTILE_SITE_KEY: bindings.secret(),
  TURNSTILE_SECRET_KEY: bindings.secret(),
};

/** 手元と自動のテストのデータベースと設定の値。必ず通る Turnstile のテスト用の鍵を使う */
const local = {
  // 手元のデータベースを見分けるだけの ID。package.json の predev が表を作る先と同じにする
  DB: bindings.d1({ name: "tsuduri", id: "00000000-0000-4000-8000-000000000000" }),
  ADMIN_IDS: bindings.text("admin"),
  TURNSTILE_SITE_KEY: bindings.text("1x00000000000000000000AA"),
  TURNSTILE_SECRET_KEY: bindings.text("1x0000000000000000000000000000000AA"),
};

export default defineConfig(({ mode }) => ({
  worker: {
    name: "tsuduri",
    compatibilityDate: "2026-12-01",
    entrypoint,
    // 前の版の処理が、今のデータベースにつながったまま別のアドレスで開けるのを防ぐ
    previewUrls: false,
    assets: { notFoundHandling: "single-page-application" },
    // 日本時間の午前 4 時
    triggers: [triggers.scheduled({ schedule: "0 19 * * *" })],
    // 要求ごとの記録には利用者の IP アドレスが入るので、エラーの記録だけを残す
    observability: { logs: { enabled: true, invocationLogs: false } },
    env: {
      ASSETS: bindings.assets(),
      ...(mode === "production" ? published : local),
    },
  },
}));
