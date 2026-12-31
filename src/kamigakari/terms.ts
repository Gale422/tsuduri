import type { Choice, ChoiceGroup } from "../common/choice";

/** 主能力値の名前。シートに出す順に並ぶ */
export const abilityNames = ["体力", "敏捷", "知性", "精神", "幸運"] as const;
export type AbilityName = (typeof abilityNames)[number];

/** 種族の主能力値の 3 つの型 */
export const abilityTypes = ["戦士", "汎用", "魔法"] as const;
export type AbilityType = (typeof abilityTypes)[number];

/** 修正がない判定で振るダイスの数 */
export const basicDice = 2;

/** 倍率の変更がない時に、生命力の計算で世界干渉LV に掛ける数 */
export const basicLifeMultiplier = 3;

/** 世界干渉LV の最大 */
export const maxLevel = 20;

/** 世界干渉LV に使える数か */
export const isLevel = (value: number): boolean =>
  Number.isInteger(value) && value >= 1 && value <= maxLevel;

/**
 * キャラクターを作る時の世界干渉LV の決め方。
 * level は決められた LV から、経験値を消費せずに始める。exp は LV 1 から、受け取った経験値を消費して上げる
 */
export type CreationMethod = "level" | "exp";

/** 作成方法の選択肢。シートに出す順に並ぶ */
export const creationMethods: readonly Choice<CreationMethod>[] = [
  { value: "level", label: "レベル式" },
  { value: "exp", label: "経験値式" },
];

/** 世界干渉LV が level のキャラクターを作る時の所持金 */
export const creationGoldOf = (level: number): number => (level - 1) * 1500 + 5000;

/** 世界干渉LV が 1 上がるごとに選べる主能力値の数 */
export const growthLimit = 2;

/** 副能力値の名前。シートに出す順に並ぶ */
export const derivedNames = ["物D", "魔D", "行動値", "生命力"] as const;
export type DerivedName = (typeof derivedNames)[number];

/** 判定に使う戦闘値の名前。シートに出す順に並ぶ */
export const checkNames = ["命中", "回避", "発動", "抵抗", "看破"] as const;
export type CheckName = (typeof checkNames)[number];

/** 判定に使う戦闘値の元になる主能力値 */
export const abilityOfCheck = {
  命中: "体力",
  回避: "敏捷",
  発動: "知性",
  抵抗: "精神",
  看破: "幸運",
} as const satisfies Record<CheckName, AbilityName>;

/** 称号の 2 つのタイプ */
export const titleTypes = ["A", "B"] as const;
export type TitleType = (typeof titleTypes)[number];

/** 高位タレントで取得した称号の最大の数。メイン称号とサブ称号と合わせて 10 個になる */
export const acquiredTitleLimit = 8;

/** 戦闘修正の名前。シートに出す順に並ぶ */
export const modifierNames = [...checkNames, ...derivedNames] as const;
export type ModifierName = (typeof modifierNames)[number];

/** 戦闘値の名前。シートに出す順に並ぶ */
export const combatNames = [...modifierNames, "装甲", "結界"] as const;
export type CombatName = (typeof combatNames)[number];

export const isCheckName = (name: CombatName): name is CheckName =>
  (checkNames as readonly string[]).includes(name);
export const isModifierName = (name: CombatName): name is ModifierName =>
  (modifierNames as readonly string[]).includes(name);

/** 攻撃の種類。シートに出す順に並ぶ */
export const attackKinds = ["物理攻撃", "魔法攻撃"] as const;
export type AttackKind = (typeof attackKinds)[number];

/** 物理攻撃か魔法攻撃だけに使う項目が、どちらに使うものか */
export const attackKindOf: Partial<Record<CombatName, AttackKind>> = {
  命中: "物理攻撃",
  物D: "物理攻撃",
  発動: "魔法攻撃",
  魔D: "魔法攻撃",
};

/** 種族と能力値タイプのほかのプロフィールの項目 */
export const profileNames = [
  "種別",
  "種族特典",
  "表の職業",
  "組織",
  "年齢",
  "性別",
  "身長",
  "体重",
] as const;
export type ProfileName = (typeof profileNames)[number];

/** キャラクターの形状や生態を表す種別 */
export const creatureKinds = [
  "人型",
  "魔獣",
  "怪蟲",
  "植物",
  "機械",
  "不死",
  "幻獣",
  "混沌",
] as const;

export const genders = ["男", "女", "その他", "なし", "不明", "不詳"] as const;

/** ライフパスの項目。シートに出す順に並ぶ */
export const lifePathNames = ["経緯", "霊紋の位置", "霊紋の形状", "目的"] as const;
export type LifePathName = (typeof lifePathNames)[number];

/** 高位タレントを取得できる世界干渉LV の間隔 */
export const highTalentInterval = 5;
export const highTalentLevels = ["5", "10", "15", "20"] as const;

/** タレントの名称の前に付く印 */
export const talentMarks = ["無印", "●", "◎", "※"] as const;
export type TalentMark = (typeof talentMarks)[number];

/** 1 つだけのタイミング */
export const singleTimings = ["開始", "準備", "攻撃", "防御", "終了", "特殊", "常時"] as const;

export const talentTimings = [
  ...singleTimings,
  "開始／特殊",
  "開始／終了",
  "準備／特殊",
  "準備／攻撃",
  "攻撃／特殊",
] as const;

export const talentRanges = [
  "使用者",
  "近接状態",
  "3マス",
  "4マス",
  "5マス",
  "6マス",
  "7マス",
  "8マス",
  "10マス",
  "17マス",
  "移動2マス",
  "移動3マス",
  "移動4マス",
  "移動5マス",
  "移動7マス",
  "戦闘地帯",
  "アイテム",
  "その他",
] as const;

export const talentTargets = [
  "使用者",
  "1体",
  "2体",
  "範囲",
  "戦闘地帯",
  "1体（1マス）",
  "2体（2マス）",
  "アイテム",
  "その他",
] as const;

/** 使用回数の制限がないことを表す語 */
export const unlimited = "―";

/** 使用回数の制限の候補。制限がないことを表す語のほかは、期間ごとに回数を選ぶ */
export const limitSuggestions: readonly (string | ChoiceGroup)[] = [
  unlimited,
  ...["ターン中", "戦闘中", "シーン中", "セッション中"].map((period) => ({
    label: period,
    choices: Array.from({ length: 9 }, (_, index) => {
      const count = `${index + 1}回`;
      return { value: `1${period}${count}`, label: count };
    }),
  })),
];

/** 世界干渉LV が level になった時を表す語 */
export const levelName = (level: number) => (level === 1 ? "作成時" : `LV${level}`);

/** 高位タレントで取得した index 番目の称号の呼び名。index は 0 から数える */
export const acquiredTitleName = (index: number) => `${index + 3}つ目の称号`;

/** 感情の行の番号と、相手と感情の欄のプレースホルダー。シートの感情は、行と同じ数だけある */
export const emotionRows = [
  { number: "①", target: "作成時に決めた相手", feeling: "相手への感情" },
  { number: "②", target: "同じセッションのPC", feeling: "PCへの感情" },
  { number: "③", target: "ハンドアウトの相手", feeling: "指定か自由" },
  ...["④", "⑤", "⑥", "⑦"].map((number) => ({
    number,
    target: "セッション中の相手",
    feeling: "相手への感情",
  })),
];

/** 原文が載っている本とページの書き方の例 */
export const referenceExample = "例: 基本 p79";

/** コストに書く出目 */
export const costSymbols = ["1", "2", "3", "4", "5", "6", "偶", "奇", "ゾロ目", "連番"] as const;

export const weaponKinds = ["肉弾武器", "射撃武器", "魔法武器"] as const;
export type WeaponKind = (typeof weaponKinds)[number];

/** 武器の種別ごとの、攻撃の判定とダメージに使う戦闘値 */
export const attackNamesOf = {
  肉弾武器: { check: "命中", damage: "物D" },
  射撃武器: { check: "命中", damage: "物D" },
  魔法武器: { check: "発動", damage: "魔D" },
} as const satisfies Record<WeaponKind, { check: CheckName; damage: DerivedName }>;

/** 肉弾武器の形状 */
export const meleeShapes = ["剣", "槍", "斧", "鎚"] as const;

/** 武器・盾の種別 */
export const handItemKinds = [...weaponKinds, "盾"] as const;
export type HandItemKind = (typeof handItemKinds)[number];

export const isWeaponKind = (kind: HandItemKind): kind is WeaponKind =>
  (weaponKinds as readonly string[]).includes(kind);

/** 装備するのに使う手の数。両片手のものは、片手でも両手でも装備できる */
export const usages = ["片手", "両片手", "両手"] as const;
export type Usage = (typeof usages)[number];

/** 鎧と盾のデータにある戦闘値の修正。シートに出す順に並ぶ */
export const armorValueNames = [
  "回避",
  "行動値",
  "装甲",
  "結界",
] as const satisfies readonly CombatName[];
export type ArmorValueName = (typeof armorValueNames)[number];

/** 装飾を装備する部位 */
export const accessoryParts = ["頭", "手", "足", "腰", "背中"] as const;

/** 所持品の種別の候補。シートに出す順に並ぶ */
export const belongingKinds = ["常備", "消耗", "素材", "武器", "防具", "装飾"] as const;

/** 移動の種類。シートに出す順に並ぶ */
export const moveNames = ["簡易移動", "戦闘移動", "全力移動"] as const;
export type MoveName = (typeof moveNames)[number];

/** 攻撃の種類ごとの、距離と対象とランクの修正の名前 */
export const attackBonusNamesOf = {
  物理攻撃: { range: "物理攻撃の距離", target: "物理攻撃の対象", rank: "物理ランク" },
  魔法攻撃: { range: "魔法攻撃の距離", target: "魔法攻撃の対象", rank: "魔法ランク" },
} as const satisfies Record<AttackKind, Record<"range" | "target" | "rank", string>>;

/** 攻撃の距離と対象とランクの修正の名前。シートに出す順に並ぶ */
export const attackBonusNames = attackKinds.flatMap((kind) =>
  Object.values(attackBonusNamesOf[kind]),
);
export type AttackBonusName = (typeof attackBonusNames)[number];

/** 追加効果で修正できる値 */
export type BonusTarget = CombatName | `${AbilityName}判定` | MoveName | AttackBonusName;

/** 追加効果で修正できる値を、選択欄に並べる順に種類ごとにまとめたもの */
export const bonusTargetGroups: readonly { label: string; targets: readonly BonusTarget[] }[] = [
  { label: "戦闘値", targets: combatNames },
  { label: "主能力値の判定", targets: abilityNames.map((name) => `${name}判定` as const) },
  { label: "移動", targets: moveNames },
  { label: "攻撃の距離・対象・ランク", targets: attackBonusNames },
];

/** 追加効果で修正できる値のすべて */
export const bonusTargets = bonusTargetGroups.flatMap(({ targets }) => targets);
