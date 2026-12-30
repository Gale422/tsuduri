import { officialExplorerSets } from "../../game-data/kamigakari/explorer-sets";
import { officialLatentTraits } from "../../game-data/kamigakari/latent-traits";
import { officialRaces } from "../../game-data/kamigakari/races";
import { officialTitles } from "../../game-data/kamigakari/titles";

export { default as page } from "./EditPage.vue";
export const gameData = {
  officialRaces,
  officialTitles,
  officialExplorerSets,
  officialLatentTraits,
};
