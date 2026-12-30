import { valuesOf } from "../common/choice";
import { numberOf } from "../common/number-field-value";
import type { NumberFieldValue } from "../common/number-field-value";
import {
  adjusted,
  atMost,
  fields,
  filledListOf,
  fixedListOf,
  flag,
  listOf,
  number,
  numberField,
  oneOf,
  someOf,
  text,
} from "../common/reader";
import { recordOf } from "../common/records";
import { commonContentReaders, commonEntryNames } from "../sheet/content";
import type { CommonContent } from "../sheet/content";
import { contentForOthers } from "../sheet/for-others";
import { onlyTransactions } from "../sheet/transactions";
import { disclosed } from "../sheet/visibility";
import type { Secrecy } from "../sheet/visibility";
import {
  abilityNames,
  abilityTypes,
  acquiredTitleLimit,
  armorValueNames,
  bonusTargets,
  combatNames,
  creationGoldOf,
  creationMethods,
  derivedNames,
  emotionRows,
  growthLimit,
  handItemKinds,
  isLevel,
  isWeaponKind,
  lifePathNames,
  maxLevel,
  modifierNames,
  moveNames,
  profileNames,
  talentMarks,
  titleTypes,
  usages,
} from "./terms";
import type {
  AbilityName,
  AbilityType,
  ArmorValueName,
  BonusTarget,
  CombatName,
  CreationMethod,
  DerivedName,
  HandItemKind,
  LifePathName,
  ModifierName,
  MoveName,
  ProfileName,
  TalentMark,
  TitleType,
  Usage,
  WeaponKind,
} from "./terms";

/** 作成レギュレーション。今の作成方法で使わない値も、作成方法を戻した時のために残す */
export interface Regulation {
  method: CreationMethod;
  /** 作成時の世界干渉LV */
  level: number;
  exp: NumberFieldValue;
  gold: NumberFieldValue;
  memo: string;
}

/** 作成方法で決まる、作成時の世界干渉LV と、作成時に受け取る経験値 */
export const creationOf = ({ method, level, exp }: Regulation): { level: number; exp: number } =>
  method === "level" ? { level, exp: 0 } : { level: 1, exp: numberOf(exp) };

/** シートに入力した種族。未選択の能力値タイプは空の文字列 */
export interface SheetRace {
  name: string;
  abilityType: AbilityType | "";
  abilities: Record<AbilityName, NumberFieldValue>;
}

/** シートに入力した称号。未選択のタイプは空の文字列 */
export interface SheetTitle {
  name: string;
  type: TitleType | "";
}

/** 称号の名前の後にタイプを付けた語 */
export const titleText = ({ name, type }: SheetTitle): string => `${name}${type}`;

/** シートに入力したメイン称号 */
export interface SheetMainTitle extends SheetTitle {
  modifiers: Record<ModifierName, NumberFieldValue>;
}

/** 高位タレントの効果で取得した称号。level は取得した世界干渉LV で、数でない文字も書ける */
export interface AcquiredTitle extends SheetTitle {
  level: string;
}

/** シートに入力したタレント */
export interface Talent {
  mark: TalentMark;
  name: string;
  timing: string;
  range: string;
  target: string;
  cost: string;
  /** ほかの効果で変更した後のコスト。変更した順に並ぶ */
  changedCosts: string[];
  /** コストの代わりに支払えるコスト */
  alternativeCosts: string[];
  /** 消費済みとして扱うコストの個数 */
  paidCounts: NumberFieldValue[];
  /** 使用回数の制限 */
  limit: string;
  source: string;
  effect: string;
  /** 原文が載っている本とページ */
  reference: string;
}

export type TalentFrameKind = "潜在" | "種族" | "自動" | "選択";

/** タレントを置く場所。talents の 2 つ目以降は、前のタレントの効果で取得したもの */
export interface TalentPlace {
  talents: Talent[];
}

/** 世界干渉LV ごとに決まっているタレントの枠 */
export interface TalentFrame extends TalentPlace {
  level: number;
  kind: TalentFrameKind;
}

export type CombatValues = Record<CombatName, NumberFieldValue>;

/** 追加効果が 1 つの値に足す修正。未選択の対象は空の文字列 */
export interface Bonus {
  target: BonusTarget | "";
  value: NumberFieldValue;
}

/** 装備品の追加効果 */
export interface ItemEffect {
  name: string;
  description: string;
  /** 使用回数の制限 */
  limit: string;
  price: NumberFieldValue;
  bonuses: Bonus[];
}

/** 装備できるアイテム */
export interface Item {
  equipped: boolean;
  name: string;
  memo: string;
  /** 追加効果の価格を含めない価格 */
  price: NumberFieldValue;
  /** 原文が載っている本とページ */
  reference: string;
  effects: ItemEffect[];
}

/** 武器の修正のうち、片手と両手のどちらで装備するかで変わるもの */
export interface GripModifiers {
  damage: NumberFieldValue;
  initiative: NumberFieldValue;
}

type ArmorValues = Record<ArmorValueName, NumberFieldValue>;

/** 武器か盾。今の種別で使わない値も、種別を戻した時のために残す */
export interface HandItem extends Item {
  kind: HandItemKind;
  usage: Usage;
  /** 用法が両片手の武器を、両手で装備しているか */
  heldInBothHands: boolean;
  /** 盾の修正 */
  values: ArmorValues;
  /** 武器の距離と対象 */
  range: string;
  target: string;
  /** 肉弾武器の形状 */
  shape: string;
  /** 名称の前に「※」が付く射撃武器か */
  marked: boolean;
  /** 「※」が付く射撃武器に、戦闘値の物D を足すか */
  addsBattleDamage: boolean;
  /** 魔法武器の抵抗と属性とランク */
  resist: string;
  attribute: string;
  rank: string;
  /** 武器の命中か発動の修正 */
  check: NumberFieldValue;
  /** 武器の修正。用法が両片手の武器では、片手で装備する時の修正 */
  modifiers: GripModifiers;
  /** 用法が両片手の武器を、両手で装備する時の修正 */
  bothHandsModifiers: GripModifiers;
}

export type Weapon = HandItem & { kind: WeaponKind };

export const isWeapon = (item: HandItem): item is Weapon => isWeaponKind(item.kind);

/** 名称の前に「※」が付く射撃武器か */
export const isMarkedGun = ({ kind, marked }: HandItem): boolean => kind === "射撃武器" && marked;

/** 片手でも両手でも装備できる武器か */
export const hasTwoGrips = (item: HandItem): boolean => isWeapon(item) && item.usage === "両片手";

/** 鎧 */
export interface Armor extends Item {
  values: ArmorValues;
}

/** 装飾 */
export interface Accessory extends Item {
  part: string;
}

/** 持っているアイテムか素材の 1 種類。種別は候補にない文字も書ける */
export interface Belonging {
  name: string;
  count: NumberFieldValue;
  kind: string;
  /** 1 個の価格 */
  price: NumberFieldValue;
  effect: string;
}

interface Emotion {
  target: string;
  feeling: string;
}

/** 感情に何か書いてあるか */
export const isFilledEmotion = ({ target, feeling }: Emotion): boolean =>
  target !== "" || feeling !== "";

interface Connection {
  name: string;
  relation: string;
  memo: string;
}

/** 参加したセッション。exp と gold は四則演算の式 */
export interface Session {
  date: string;
  title: string;
  exp: string;
  gold: string;
  gm: string;
  members: string;
  memo: string;
}

/** 神我狩のシートの中身 */
export interface SheetContent extends CommonContent {
  regulation: Regulation;
  /** 取得した探索者セットの名前。未選択なら空の文字列 */
  explorerSet: string;
  race: SheetRace;
  profile: Record<ProfileName, string>;
  lifePath: Record<LifePathName, { name: string; description: string }>;
  mainTitle: SheetMainTitle;
  subTitle: SheetTitle;
  acquiredTitles: AcquiredTitle[];
  /** 作成時に 1 を足す主能力値。未選択なら空の文字列 */
  creationBonus: AbilityName | "";
  abilityExtra: Record<AbilityName, NumberFieldValue>;
  /** 表の職業が判定の達成値に足す修正 */
  occupationExtra: Record<AbilityName, NumberFieldValue>;
  checkExtra: Record<AbilityName, NumberFieldValue>;
  diceExtra: Record<AbilityName, NumberFieldValue>;
  derivedExtra: Record<DerivedName, NumberFieldValue>;
  /** 生命力の計算で世界干渉LV に掛ける数。changed の間だけ value を使う */
  lifeMultiplier: { changed: boolean; value: NumberFieldValue };
  spiritLimit: NumberFieldValue;
  /** 世界干渉LV 2 から 1 つずつ、上がった時に選んだ主能力値 */
  growths: AbilityName[][];
  /** 潜在特性の枠は、どのキャラクターも同じなので含めない */
  talentFrames: TalentFrame[];
  /** 枠に置かずに残しておくタレント */
  talentCandidates: TalentPlace[];
  handItems: HandItem[];
  /** 武器を同時に 2 つ以上装備できるタレントを取得済みか */
  equipsMultipleWeapons: boolean;
  armors: Armor[];
  accessories: Accessory[];
  battleExtra: CombatValues;
  totalExtra: CombatValues;
  moveExtra: Record<MoveName, NumberFieldValue>;
  gold: { auto: boolean; amount: string };
  belongings: Belonging[];
  transactions: string;
  emotions: Emotion[];
  connections: Connection[];
  memo: string;
  freeHistory: string;
  sessions: Session[];
}

/** 「データ・数値のみ秘匿」のシートでも、ほかの人に見せる欄と一覧の値の名前 */
export const openFieldNames = [
  "name",
  "kana",
  "epithet",
  "image",
  "tags",
  "年齢",
  "性別",
  "memo",
  "freeHistory",
] as const satisfies readonly (keyof SheetContent | ProfileName | "image")[];

/** 複数行の書式を使える欄の名前から引く、コメントアウトの行の、ほかの人に渡す時の替え方 */
const commentReplacements = {
  /** 所持金の計算に使う金額の式だけを残す */
  transactions: (comment: string) => `//${onlyTransactions(comment)}`,
  memo: () => "",
  freeHistory: () => "",
};

/** 複数行の書式を使える欄の名前 */
export type MultilineField = keyof typeof commentReplacements;

const readRegulation = fields<Regulation>(
  {
    method: oneOf(valuesOf(creationMethods), "level"),
    level: adjusted(number(1), (level) => (isLevel(level) ? level : 1)),
    exp: numberField(0),
    gold: numberField(creationGoldOf(1)),
    memo: text(),
  },
  { gold: "money", memo: "note" },
);

/** 名前ごとの数値の欄を読む処理を作る */
const numberFields = <K extends string>(names: readonly K[]) =>
  fields<Record<K, NumberFieldValue>>(recordOf(names, () => numberField()));

const readRace = fields<SheetRace>(
  {
    name: text(),
    abilityType: oneOf(["", ...abilityTypes], ""),
    abilities: numberFields(abilityNames),
  },
  { name: "" },
);

const readProfile = fields<Record<ProfileName, string>>(
  { ...recordOf(profileNames, () => text()), 種別: text("人型") },
  { ...recordOf(profileNames, (name) => `profile${name}`), 年齢: "age", 性別: "gender" },
);

const titleReaders = { name: text(), type: oneOf(["", ...titleTypes], "") };
const readTitle = fields<SheetTitle>(titleReaders);
const readMainTitle = fields<SheetMainTitle>({
  ...titleReaders,
  modifiers: numberFields(modifierNames),
});
const readAcquiredTitle = fields<AcquiredTitle>({ ...titleReaders, level: text() });

/** 高位タレントの効果で取得した空の称号を作る */
export const emptyAcquiredTitle = () => readAcquiredTitle(undefined);

const readTalent = fields<Talent>({
  mark: oneOf(talentMarks, "無印"),
  name: text(),
  timing: text(),
  range: text(),
  target: text(),
  cost: text(),
  changedCosts: listOf(text()),
  alternativeCosts: listOf(text()),
  paidCounts: listOf(numberField()),
  limit: text(),
  source: text(),
  effect: text(),
  reference: text(),
});

/** 空のタレントを作る */
export const emptyTalent = () => readTalent(undefined);

const readTalentPlace = fields<TalentPlace>({ talents: filledListOf(readTalent) });

/** 空のタレントを置いた場所を作る。タレントの数は base と同じにし、base がなければ 1 つにする */
export const emptyPlace = (base?: TalentPlace) =>
  readTalentPlace({ talents: base?.talents.map(() => emptyTalent()) });

const readBonus = fields<Bonus>({
  target: oneOf(["", ...bonusTargets], ""),
  value: numberField(),
});

/** 空の修正を作る */
export const emptyBonus = () => readBonus(undefined);

const readItemEffect = fields<ItemEffect>({
  name: text(),
  description: text(),
  limit: text(),
  price: numberField(),
  bonuses: filledListOf(readBonus),
});

/** 空の追加効果を作る。空の修正を base と同じ数だけ付け、base がなければ 1 つ付ける */
export const emptyItemEffect = (base?: Pick<ItemEffect, "bonuses">) =>
  readItemEffect({ bonuses: base?.bonuses.map(emptyBonus) });

const itemReaders = {
  equipped: flag(true),
  name: text(),
  memo: text(),
  price: numberField(),
  reference: text(),
  effects: listOf(readItemEffect),
};

const readGripModifiers = fields<GripModifiers>({
  damage: numberField(),
  initiative: numberField(),
});

const readHandItem = fields<HandItem>(
  {
    ...itemReaders,
    kind: oneOf(handItemKinds, "肉弾武器"),
    usage: oneOf(usages, "片手"),
    heldInBothHands: flag(false),
    values: numberFields(armorValueNames),
    range: text(),
    target: text(),
    shape: text(),
    marked: flag(false),
    addsBattleDamage: flag(false),
    resist: text(),
    attribute: text(),
    rank: text(),
    check: numberField(),
    modifiers: readGripModifiers,
    bothHandsModifiers: readGripModifiers,
  },
  { check: "modifiersCheck" },
);

const readArmor = fields<Armor>({ ...itemReaders, values: numberFields(armorValueNames) });

const readAccessory = fields<Accessory>({
  ...itemReaders,
  effects: listOf(readItemEffect, () => [emptyItemEffect()]),
  part: text(),
});

/** 空の追加効果を、item と同じ数だけ作る。item がなければ undefined */
const emptyEffectsOf = (item?: Partial<Item>) => item?.effects?.map(emptyItemEffect);

/**
 * 装備中の空の武器か盾を作る。種別と空の追加効果の数は base と同じにする。
 * base がなければ、追加効果のない肉弾武器にする
 */
export const emptyHandItem = (base?: Partial<HandItem>) =>
  readHandItem({ kind: base?.kind, effects: emptyEffectsOf(base) });

/** 装備中の空の鎧を作る。空の追加効果を base と同じ数だけ付ける */
export const emptyArmor = (base?: Armor) => readArmor({ effects: emptyEffectsOf(base) });

/** 装備中の空の装飾を作る。空の追加効果を base と同じ数だけ付け、base がなければ 1 つ付ける */
export const emptyAccessory = (base?: Accessory) =>
  readAccessory({ effects: emptyEffectsOf(base) });

const readBelonging = fields<Belonging>({
  name: text(),
  count: numberField(1),
  kind: text(),
  price: numberField(),
  effect: text(),
});

/** 個数が 1 の空の所持品を作る */
export const emptyBelonging = () => readBelonging(undefined);

const readEmotion = fields<Emotion>({ target: text(), feeling: text() });
const readConnection = fields<Connection>(
  { name: text(), relation: text(), memo: text() },
  { memo: "note" },
);
const readSession = fields<Session>(
  {
    date: text(),
    title: text(),
    exp: text(),
    gold: text(),
    gm: text(),
    members: text(),
    memo: text(),
  },
  { gold: "money", members: "member", memo: "note" },
);

/** 空の感情を作る */
export const emptyEmotion = () => readEmotion(undefined);

/** 空のコネクションを作る */
export const emptyConnection = () => readConnection(undefined);

/** 空のセッションを作る */
export const emptySession = () => readSession(undefined);

/** level になった時に増えるタレントの枠を、シートに並べる順に作る */
function talentFramesOf(level: number): TalentFrame[] {
  const kinds: TalentFrameKind[] =
    level === 1
      ? ["種族", "種族", "自動", "自動", "選択", "選択"]
      : level % 10 === 0
        ? ["選択", "種族", "自動"]
        : level % 5 === 0
          ? ["選択", "種族"]
          : ["選択"];
  return kinds.map((kind) => ({ level, kind, ...emptyPlace() }));
}

const times = <T>(count: number, make: (index: number) => T) =>
  Array.from({ length: count }, (_, index) => make(index));

type SheetFields = Omit<SheetContent, "talentFrames"> & { talentFrames: TalentPlace[] };

const readSheetFields = fields<SheetFields>(
  {
    format: adjusted(number(1), () => 1),
    ...commonContentReaders,
    regulation: readRegulation,
    explorerSet: text(),
    race: readRace,
    profile: readProfile,
    lifePath: fields<SheetContent["lifePath"]>(
      recordOf(lifePathNames, () => fields({ name: text(), description: text() })),
    ),
    mainTitle: readMainTitle,
    subTitle: readTitle,
    acquiredTitles: atMost(acquiredTitleLimit, listOf(readAcquiredTitle)),
    creationBonus: oneOf(["", ...abilityNames], ""),
    abilityExtra: numberFields(abilityNames),
    occupationExtra: numberFields(abilityNames),
    checkExtra: numberFields(abilityNames),
    diceExtra: numberFields(abilityNames),
    derivedExtra: numberFields(derivedNames),
    lifeMultiplier: fields({ changed: flag(false), value: numberField(5) }),
    spiritLimit: numberField(4),
    growths: atMost(maxLevel - 1, listOf(someOf(abilityNames, growthLimit))),
    talentFrames: listOf(readTalentPlace),
    talentCandidates: listOf(readTalentPlace),
    handItems: listOf(readHandItem, () => [
      emptyHandItem({ kind: "肉弾武器" }),
      emptyHandItem({ kind: "盾" }),
    ]),
    equipsMultipleWeapons: flag(false),
    armors: listOf(readArmor, () => [emptyArmor()]),
    accessories: listOf(readAccessory, () => times(2, () => emptyAccessory())),
    battleExtra: numberFields(combatNames),
    totalExtra: numberFields(combatNames),
    moveExtra: numberFields(moveNames),
    gold: fields({ auto: flag(true), amount: text() }, { amount: "" }),
    belongings: listOf(readBelonging),
    transactions: text(),
    emotions: fixedListOf(readEmotion, emotionRows.length),
    connections: listOf(readConnection, () => [emptyConnection()]),
    memo: text(),
    freeHistory: text(),
    sessions: listOf(readSession, () => times(3, emptySession)),
  },
  {
    ...commonEntryNames,
    regulation: "history0",
    profile: "",
    gold: "money",
    transactions: "cashbook",
    connections: "connection",
    memo: "freeNote",
    sessions: "history",
  },
);

/** シートの中身を読む。初めの値は、どの欄も初めの値の中身。タレントの枠は、世界干渉LV で決まるものにする */
export const readSheet = adjusted(readSheetFields, (sheet): SheetContent => {
  const frames = times(levelOf(sheet), (index) => talentFramesOf(index + 1)).flat();
  const talentFrames = frames.map((frame, index) => ({ ...frame, ...sheet.talentFrames[index] }));
  return { ...sheet, talentFrames };
});

/** 新しいシートの中身を作る */
export const newSheet = () => readSheet(undefined);

/**
 * 秘匿の範囲がほかの人に見せる欄だけを残して、ほかの欄を初めの値にした中身。
 * タレントの候補は消す。コメントアウトの行の文字も、収支履歴の金額の式だけを残して消す
 */
export function sheetForOthers(sheet: SheetContent, secrecy: Secrecy): SheetContent {
  const blank = newSheet();
  return {
    ...contentForOthers(sheet, blank, secrecy, openFieldNames, commentReplacements),
    profile: { ...blank.profile, ...disclosed(sheet.profile, secrecy, openFieldNames) },
    talentCandidates: [],
  };
}

/** 名前を書いた称号。メイン称号、サブ称号、高位タレントの効果で取得した称号の順に並ぶ */
export const titlesOf = ({
  mainTitle,
  subTitle,
  acquiredTitles,
}: Pick<SheetContent, "mainTitle" | "subTitle" | "acquiredTitles">): SheetTitle[] =>
  [mainTitle, subTitle, ...acquiredTitles].filter(({ name }) => name !== "");

/** シートの世界干渉LV */
export function levelOf({ growths }: Pick<SheetContent, "growths">): number {
  return growths.length + 1;
}

/** 世界干渉LV を level にして、レベルアップの記録とタレントの枠を増減する。level は 1 から最大まで */
export function changeLevel(sheet: SheetContent, level: number) {
  for (let next = levelOf(sheet) + 1; next <= level; next++) {
    sheet.growths.push([]);
    sheet.talentFrames.push(...talentFramesOf(next));
  }
  sheet.growths.length = level - 1;
  sheet.talentFrames = sheet.talentFrames.filter((frame) => frame.level <= level);
}
