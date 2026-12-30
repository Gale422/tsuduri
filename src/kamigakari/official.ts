import type { Belonging, Talent } from "./sheet";
import type { AbilityName, AbilityType, ModifierName } from "./terms";

/** 発売済みの本が名前と能力値タイプごとの主能力値を決めている種族 */
export interface OfficialRace {
  name: string;
  abilities: Record<AbilityType, Record<AbilityName, number>>;
}

/** 初期作成のキャラクターが 1 つ選んで無料で取得する、アイテムの組 */
export interface OfficialExplorerSet {
  name: string;
  items: readonly Belonging[];
}

/** 発売済みの本がどのキャラクターにも取得させる潜在特性 */
export type OfficialLatentTrait = Pick<
  Talent,
  "name" | "timing" | "range" | "target" | "cost" | "limit" | "effect" | "reference"
>;

/** 発売済みの本が名前とメイン称号の時の戦闘修正を決めている称号 */
export interface OfficialTitle {
  name: string;
  modifiers: Record<ModifierName, number>;
}
