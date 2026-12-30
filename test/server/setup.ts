import { applyD1Migrations, reset } from "cloudflare:test";
import type { D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, inject, vi } from "vitest";

declare module "vitest" {
  interface ProvidedContext {
    migrations: D1Migration[];
  }
}

beforeEach(() => applyD1Migrations(env.DB, inject("migrations")));

afterEach(async () => {
  vi.useRealTimers();
  await reset();
});
