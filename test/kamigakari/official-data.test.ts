import { expect, it } from "vitest";
import { officialExplorerSets } from "../../game-data/kamigakari/explorer-sets";
import { officialLatentTraits } from "../../game-data/kamigakari/latent-traits";

// 本から写したデータのない見本では、どれも空
it.each([
  { title: "潜在特性", data: officialLatentTraits, names: ["霊力結界", "霊紋燃焼"] },
  {
    title: "探索者セット",
    data: officialExplorerSets,
    names: ["体力型", "敏捷型", "知性型", "精神型", "幸運型"],
  },
])("$title は $names の順に並ぶ", ({ data, names }) => {
  expect([[], names]).toContainEqual(data.map(({ name }) => name));
});
