import type { GameInfo } from "./common/game-info.ts";
import { kamigakari } from "./kamigakari/game.ts";

/** サイトにあるゲーム */
export const games = [kamigakari] as const satisfies readonly GameInfo[];

/** 作成中のゲームの名前 */
export const gamesInProgress: readonly string[] = ["サタスペ", "クトゥルフ(6版)"];

/** サイトにあるゲームの略した名前 */
export type GameKey = (typeof games)[number]["game"];

/** サイトにあるゲームの略した名前か */
export const isGame = (name: string): name is GameKey => games.some(({ game }) => game === name);
