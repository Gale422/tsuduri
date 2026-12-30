import type { MultilineField } from "./sheet";

/** キャラクターデータのタブのセクションの見出し。画面に並べる順 */
export const boxTitles = {
  regulation: "作成レギュレーション",
  name: "キャラクター名・プレイヤー名",
  image: "キャラクター画像",
  race: "種族",
  titles: "称号",
  abilities: "能力値",
  growth: "レベルアップ",
  talents: "潜在特性・タレント",
  equipment: "装備品",
  gold: "所持金",
  belongings: "所持品",
  transactions: "収支履歴",
  profile: "プロフィール",
  "life-path": "ライフパス",
  emotions: "感情",
  connections: "コネクション",
  memo: "容姿・経歴・その他メモ",
  "free-history": "履歴（自由記入）",
  sessions: "セッション履歴",
} as const;

export type BoxId = keyof typeof boxTitles;

/** 複数行の書式を使える欄の、画面での名前 */
export const multilineFields: readonly string[] = Object.values({
  transactions: boxTitles.transactions,
  memo: boxTitles.memo,
  freeHistory: boxTitles["free-history"],
} satisfies Record<MultilineField, string>);

/** セクションの ID と見出し */
export function box(id: BoxId) {
  return { id, title: boxTitles[id] };
}
