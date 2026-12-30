import type { Component } from "vue";
import type { GameKey } from "./games";

/** 画面の部品と、その部品に渡すゲームのデータ */
export interface GamePage {
  page: Component;
  gameData?: object;
}

/** ゲームごとの画面を読み込む処理 */
export interface GamePages {
  list(): Promise<GamePage>;
  edit(): Promise<GamePage>;
  view(): Promise<GamePage>;
  help(): Promise<GamePage>;
}

/** 略した名前から引く、ゲームごとの画面 */
export const gamePages: Readonly<Record<GameKey, GamePages>> = {
  kamigakari: {
    list: async () => ({ page: (await import("./kamigakari/ListPage.vue")).default }),
    edit: () => import("./kamigakari/edit-page"),
    view: () => import("./kamigakari/view-page"),
    help: async () => ({ page: (await import("./kamigakari/HelpPage.vue")).default }),
  },
};
