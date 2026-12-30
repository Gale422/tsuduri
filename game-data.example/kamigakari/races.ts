import type { OfficialRace } from "../../src/kamigakari/official";

/*
 * 書き方の例
 * {
 *   name: "種族の名前",
 *   abilities: {
 *     戦士: { 体力: 1, 敏捷: 1, 知性: 1, 精神: 1, 幸運: 1 },
 *     汎用: { 体力: 1, 敏捷: 1, 知性: 1, 精神: 1, 幸運: 1 },
 *     魔法: { 体力: 1, 敏捷: 1, 知性: 1, 精神: 1, 幸運: 1 },
 *   },
 * },
 */
export const officialRaces: readonly OfficialRace[] = [];
