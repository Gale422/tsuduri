import { expect, it } from "vitest";
import { games } from "../../src/games";
import { gameNamed } from "../../src/server/games";

it.each(games)("$gameName の行動順のステータス「$initiative」は、いつも数で出る", ({ game, initiative }) => {
  const { readContent, calculate } = gameNamed(game);
  expect(calculate(readContent(undefined)).statuses[initiative]).toMatch(/^-?\d+$/);
});
