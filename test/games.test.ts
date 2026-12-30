import { expect, it } from "vitest";
import { games } from "../src/games";

/** ゲームの登録のほかの、どのゲームでも同じ部分のコード */
const sharedSources = import.meta.glob<string>(
  [
    "../src/{account,common,components,sheet,server}/**/*.{ts,vue,css}",
    "../src/*.{ts,vue,css}",
    "!../src/{games,game-pages,server/games}.ts",
  ],
  { query: "?raw", import: "default", eager: true },
);

/** ゲームの名前と、そのゲームだけの言葉 */
const ownWords: Record<(typeof games)[number]["game"], readonly string[]> = {
  kamigakari: ["世界干渉", "霊紋", "霊力", "称号", "タレント", "探索者", "種族", "潜在特性"],
};

it.each(games)("どのゲームでも同じ部分に、$gameName だけのものがない", ({ game, gameName }) => {
  const words = [game, gameName, ...ownWords[game]];
  const found = Object.entries(sharedSources).flatMap(([path, source]) =>
    words.filter((word) => source.includes(word)).map((word) => `${path}: ${word}`),
  );
  expect(Object.keys(sharedSources).length).toBeGreaterThan(0);
  expect(found).toEqual([]);
});
