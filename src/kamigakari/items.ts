import { numberOf } from "../common/number-field-value";
import type { NumberFieldValue } from "../common/number-field-value";
import { hasTwoGrips, isMarkedGun, isWeapon } from "./sheet";
import type { Accessory, Armor, GripModifiers, HandItem, Item, ItemEffect, Weapon } from "./sheet";
import { armorValueNames, attackNamesOf } from "./terms";
import type { WeaponKind } from "./terms";

const weaponTexts = [
  { key: "range", label: "距離" },
  { key: "target", label: "対象" },
] as const;

const magicWeaponTexts = [
  ...weaponTexts,
  { key: "resist", label: "抵抗" },
  { key: "attribute", label: "属性" },
  { key: "rank", label: "ランク" },
] as const;

/** 武器の性能を書くテキストの欄。kind は武器の種別 */
export const weaponTextsOf = (kind: WeaponKind) =>
  kind === "魔法武器" ? magicWeaponTexts : weaponTexts;

/** 武器のダメージと行動値の修正と、その項目名。用法が両片手の武器だけは、装備方法ごとに 1 組ずつ */
export function gripsOf(
  weapon: Weapon,
): { damage: string; initiative: string; modifiers: GripModifiers }[] {
  const { kind, modifiers, bothHandsModifiers } = weapon;
  const { damage } = attackNamesOf[kind];
  return hasTwoGrips(weapon)
    ? [
        { damage: `${damage}（片手）`, initiative: "行動値（片手）", modifiers },
        { damage: `${damage}（両手）`, initiative: "行動値（両手）", modifiers: bothHandsModifiers },
      ]
    : [{ damage, initiative: "行動値", modifiers }];
}

/** 項目名の付いた、テキストか数値の欄の値 */
export interface LabeledValue {
  label: string;
  value: string | NumberFieldValue;
}

const isFilledField = ({ value }: LabeledValue): boolean => value !== "";

/** item から、kind の武器の性能を書くテキストの欄の値を取り出す */
export const weaponTextFieldsOf = (item: HandItem, kind: WeaponKind): LabeledValue[] =>
  weaponTextsOf(kind).map(({ key, label }) => ({ label, value: item[key] }));

/** 鎧の種類に特有の欄の値 */
export const armorFieldsOf = ({ values }: Pick<Armor, "values">): LabeledValue[] =>
  armorValueNames.map((name) => ({ label: name, value: values[name] }));

/** 装飾の種類に特有の欄の値 */
export const accessoryFieldsOf = ({ part }: Accessory): LabeledValue[] => [
  { label: "部位", value: part },
];

/** 武器か盾の、今の種別と用法で使う欄の値。種別などの選択は含めない */
export function handItemFieldsOf(item: HandItem): LabeledValue[] {
  if (!isWeapon(item)) return armorFieldsOf(item);
  return [
    ...(item.kind === "肉弾武器" ? [{ label: "形状", value: item.shape }] : []),
    ...weaponTextFieldsOf(item, item.kind),
    { label: attackNamesOf[item.kind].check, value: item.check },
    ...gripsOf(item).flatMap(({ damage, initiative, modifiers }) => [
      { label: damage, value: modifiers.damage },
      { label: initiative, value: modifiers.initiative },
    ]),
  ];
}

/** 価格を読むための文字。空の価格は空の文字列 */
export const priceText = (price: NumberFieldValue): string =>
  price === "" ? "" : `${price.toLocaleString()}G`;

/** 読むために出す追加効果 */
interface ShownEffect {
  name: string;
  description: string;
  /** 対象を選んだ修正 */
  bonuses: LabeledValue[];
  /** ほかの欄の、空でない値 */
  fields: LabeledValue[];
}

const shownEffectOf = (effect: ItemEffect): ShownEffect => ({
  name: effect.name,
  description: effect.description,
  bonuses: effect.bonuses.flatMap(({ target, value }) =>
    target === "" ? [] : [{ label: target, value: numberOf(value) }],
  ),
  fields: [
    { label: "制限", value: effect.limit },
    { label: "価格", value: priceText(effect.price) },
  ].filter(isFilledField),
});

/** 読むために出す装備品。kind は種別など、fields は名称と追加効果のほかの欄の値 */
export interface ShownItem {
  name: string;
  equipped: boolean;
  kind?: string;
  fields: LabeledValue[];
  effects: ShownEffect[];
}

/** どの装備品にもある、名称と追加効果のほかの欄の値 */
const commonFieldsOf = ({ memo, price, reference }: Item): LabeledValue[] => [
  { label: "備考", value: memo },
  { label: "価格", value: priceText(price) },
  { label: "参照", value: reference },
];

/** 読むために出す装備品を作る。fields は装備品の種類に特有の欄の値で、その後にどの装備品にもある欄の値を並べる */
const shownItemOf = (item: Item, fields: LabeledValue[], kind?: string): ShownItem => ({
  name: item.name,
  equipped: item.equipped,
  kind,
  fields: [...fields, ...commonFieldsOf(item)],
  effects: item.effects.map(shownEffectOf),
});

/**
 * 読むために出す武器か盾。kind には種別と用法を並べて、片手でも両手でも装備できる武器には今の装備方法を添える。
 * 「※」が付く射撃武器には、戦闘値の物D を足すかも並べる
 */
export function shownHandItemOf(item: HandItem): ShownItem {
  const grip = item.heldInBothHands ? "両手" : "片手";
  const isMarked = isMarkedGun(item);
  return shownItemOf(
    isMarked ? { ...item, name: `※${item.name}` } : item,
    [
      ...handItemFieldsOf(item),
      ...(isMarked
        ? [{ label: "戦闘値の物D", value: item.addsBattleDamage ? "足す" : "足さない" }]
        : []),
    ],
    `${item.kind}・${item.usage}${hasTwoGrips(item) ? `（今は${grip}）` : ""}`,
  );
}

/** 読むために出す鎧 */
export const shownArmorOf = (item: Armor): ShownItem => shownItemOf(item, armorFieldsOf(item));

/** 読むために出す装飾 */
export const shownAccessoryOf = (item: Accessory): ShownItem =>
  shownItemOf(item, accessoryFieldsOf(item));

/** 追加効果に入力があるか。対象を選んでいない修正の値は、入力に数えない */
export function isFilledEffect(effect: ItemEffect): boolean {
  const { name, description, bonuses, fields } = shownEffectOf(effect);
  return name !== "" || description !== "" || bonuses.length > 0 || fields.length > 0;
}

/** 装備品のテキストか数値の欄か追加効果に、入力があるか。fields は装備品の種類に特有の欄の値 */
export const isFilled = (item: Item, fields: readonly LabeledValue[]): boolean =>
  item.name !== "" ||
  [...fields, ...commonFieldsOf(item)].some(isFilledField) ||
  item.effects.some(isFilledEffect);
