import { evaluate } from "../common/expression";
import { numberOf } from "../common/number-field-value";
import { recordOf, sum } from "../common/records";
import { sumOfTransactions } from "../sheet/transactions";
import { kamigakari } from "./game";
import { handItemFieldsOf, isFilled } from "./items";
import { creationOf, hasTwoGrips, isMarkedGun, isWeapon, levelOf } from "./sheet";
import type { GripModifiers, HandItem, Item, SheetContent, Weapon } from "./sheet";
import {
  abilityNames,
  abilityOfCheck,
  armorValueNames,
  attackBonusNames,
  attackNamesOf,
  basicDice,
  basicLifeMultiplier,
  checkNames,
  combatNames,
  derivedNames,
  isModifierName,
  moveNames,
  weaponKinds,
} from "./terms";
import type {
  AbilityName,
  AttackBonusName,
  BonusTarget,
  CheckName,
  CombatName,
  DerivedName,
  MoveName,
  WeaponKind,
} from "./terms";

/** 戦闘値と装備品の修正などを足した総計 */
export interface CombatTotal {
  name: CombatName;
  /** 装備中の武器の種別で値が分かれる時の、種別を表す語。分かれない時は空の文字列 */
  weapon: string;
  /** 装備品の修正の合計 */
  gear: number;
  /** 戦闘値を足していないか */
  withoutBattle: boolean;
  value: number;
}

/** 武器攻撃の判定とダメージ。weaponCount は修正を足し合わせた武器の数 */
interface AttackValues {
  weaponCount: number;
  check: CombatTotal;
  damage: CombatTotal;
}

/**
 * ある武器の武器攻撃。kind は武器の種別。
 * usedInTotals は総計に使う武器か。使わない武器の値は、その武器だけを装備した時のもの
 */
export interface Attack extends AttackValues {
  kind: WeaponKind;
  usedInTotals: boolean;
  /** 総計に使うかによらず、その武器だけを装備した時の値 */
  alone: AttackValues;
}

/** シートの入力から計算する値 */
export interface Totals {
  level: number;
  /** creation は作成時に上げた分、gear は装備品の修正の合計、check は判定の達成値に足す値 */
  abilities: Record<
    AbilityName,
    { creation: number; growth: number; value: number; gear: number; check: number; dice: number }
  >;
  lifeMultiplier: number;
  derived: Record<DerivedName, { base: number; value: number }>;
  /** ability は主能力値か副能力値、battle は戦闘値。totals は 1 つか、武器の種別ごとに 1 つ */
  combat: Record<CombatName, { ability: number; battle: number; totals: CombatTotal[] }>;
  initiative: number;
  life: number;
  dice: Record<CheckName, number>;
  /** シートの武器・盾と同じ順に並べた武器攻撃。盾と空の武器は undefined */
  attacks: (Attack | undefined)[];
  /** 移動力のマスの数。gear は装備品の修正の合計 */
  moves: Record<MoveName, { base: number; gear: number; value: number }>;
  /** 装備品が攻撃の距離と対象とランクに足す修正の合計 */
  attackBonuses: Record<AttackBonusName, number>;
  /** next は次の世界干渉LV に上げる時に消費する分。最大の LV では undefined */
  exp: { gained: number; spent: number; rest: number; next: number | undefined };
  gold: { sessions: number; transactions: number; total: number };
}

/** items の追加効果が target に足す修正の合計 */
function bonusOf(items: readonly Item[], target: BonusTarget): number {
  const bonuses = items.flatMap(({ effects }) => effects.flatMap((effect) => effect.bonuses));
  return sum(bonuses.filter((bonus) => bonus.target === target).map(({ value }) => numberOf(value)));
}

/** 今の装備方法での武器の修正 */
function gripModifiersOf(weapon: Weapon): GripModifiers {
  const inBothHands = hasTwoGrips(weapon) && weapon.heldInBothHands;
  return inBothHands ? weapon.bothHandsModifiers : weapon.modifiers;
}

/** その武器のダメージに戦闘値を足さないか */
function excludesBattleDamage(weapon: Weapon): boolean {
  return isMarkedGun(weapon) && !weapon.addsBattleDamage;
}

const isFilledHandItem = (item: HandItem) => isFilled(item, handItemFieldsOf(item));

/** 世界干渉LV を 1 上げる時に消費する経験値。LV 2 に上げる時から最大の LV に上げる時まで順に並ぶ */
const levelCosts = [
  100, 150, 200, 200, 250, 300, 300, 400, 500, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300,
  1500,
];

/** シートの入力から、画面に出す値をすべて計算する */
export function totalsOf(sheet: SheetContent): Totals {
  const level = levelOf(sheet);

  const equippedHandItems = sheet.handItems.filter(
    (item) => item.equipped && isFilledHandItem(item),
  );
  const shields = equippedHandItems.filter((item) => !isWeapon(item));
  const equippedWeapons = equippedHandItems.filter(isWeapon);
  /** 総計に使う武器。同時に装備できるのが 1 つだけなら、いちばん上の武器 */
  const weapons = sheet.equipsMultipleWeapons ? equippedWeapons : equippedWeapons.slice(0, 1);
  const armors = [...shields, ...sheet.armors.filter(({ equipped }) => equipped)];
  const worn = [...armors, ...sheet.accessories.filter(({ equipped }) => equipped)];
  const items = [...weapons, ...worn];

  const abilities = recordOf(abilityNames, (name) => {
    const creation = sheet.creationBonus === name ? 1 : 0;
    const growth = sheet.growths.filter((names) => names.includes(name)).length;
    const value =
      numberOf(sheet.race.abilities[name]) + creation + numberOf(sheet.abilityExtra[name]) + growth;
    const gear = bonusOf(items, `${name}判定`);
    return {
      creation,
      growth,
      value,
      gear,
      check:
        value + numberOf(sheet.occupationExtra[name]) + numberOf(sheet.checkExtra[name]) + gear,
      dice: basicDice + numberOf(sheet.diceExtra[name]),
    };
  });

  const lifeMultiplier = sheet.lifeMultiplier.changed
    ? numberOf(sheet.lifeMultiplier.value)
    : basicLifeMultiplier;
  const derivedBases: Record<DerivedName, number> = {
    物D: Math.ceil(abilities.体力.value / 2),
    魔D: Math.ceil(abilities.知性.value / 2),
    行動値: abilities.敏捷.value + 5,
    生命力: abilities.体力.value + abilities.精神.value + level * lifeMultiplier,
  };
  const derived = recordOf(derivedNames, (name) => ({
    base: derivedBases[name],
    value: derivedBases[name] + numberOf(sheet.derivedExtra[name]),
  }));

  const sources: Record<CombatName, number> = {
    ...recordOf(checkNames, (name) => abilities[abilityOfCheck[name]].value),
    ...recordOf(derivedNames, (name) => derived[name].value),
    装甲: 0,
    結界: 0,
  };
  const battles = recordOf(combatNames, (name) => {
    const modifier = isModifierName(name) ? numberOf(sheet.mainTitle.modifiers[name]) : 0;
    return sources[name] + modifier + numberOf(sheet.battleExtra[name]);
  });

  const totalOf = (name: CombatName, gear: number, withoutBattle = false): CombatTotal => ({
    name,
    weapon: "",
    gear,
    withoutBattle,
    value: (withoutBattle ? 0 : battles[name]) + gear + numberOf(sheet.totalExtra[name]),
  });

  /**
   * heldWeapons を装備した時の、kind の武器の武器攻撃の値。
   * その種別の武器の修正と、装備品すべての追加効果が足す修正を足す
   */
  function attackValuesOf(kind: WeaponKind, heldWeapons: readonly Weapon[]): AttackValues {
    const sameKind = heldWeapons.filter((each) => each.kind === kind);
    const names = attackNamesOf[kind];
    const gearOf = (name: CombatName, modifiers: number[]) =>
      sum(modifiers) + bonusOf([...heldWeapons, ...worn], name);
    return {
      weaponCount: sameKind.length,
      check: totalOf(
        names.check,
        gearOf(names.check, sameKind.map(({ check }) => numberOf(check))),
      ),
      damage: totalOf(
        names.damage,
        gearOf(names.damage, sameKind.map((each) => numberOf(gripModifiersOf(each).damage))),
        sameKind.some(excludesBattleDamage),
      ),
    };
  }

  function attackOf(weapon: Weapon): Attack {
    const { kind } = weapon;
    const usedInTotals = weapons.includes(weapon);
    const alone = attackValuesOf(kind, [weapon]);
    return { kind, usedInTotals, ...(usedInTotals ? attackValuesOf(kind, weapons) : alone), alone };
  }

  /** 総計に使う武器の、種別ごとの武器攻撃の値 */
  const attacksByKind = weaponKinds
    .filter((kind) => weapons.some((weapon) => weapon.kind === kind))
    .map((kind) => ({ kind, ...attackValuesOf(kind, weapons) }));

  /** 武器攻撃だけの値を除いた、装備品の修正の合計 */
  function gearOf(name: CombatName): number {
    const armorValue = armorValueNames.find((each) => each === name);
    return (
      bonusOf(items, name) +
      (armorValue ? sum(armors.map(({ values }) => numberOf(values[armorValue]))) : 0) +
      (name === "行動値"
        ? sum(weapons.map((weapon) => numberOf(gripModifiersOf(weapon).initiative)))
        : 0)
    );
  }

  const combat = recordOf(combatNames, (name) => {
    const byKind = attacksByKind.flatMap(({ kind, check, damage }) =>
      [check, damage]
        .filter((total) => total.name === name)
        .map((total) => ({ ...total, weapon: kind.replace("武器", "") })),
    );
    return {
      ability: sources[name],
      battle: battles[name],
      totals:
        byKind.length > 1
          ? byKind
          : [byKind[0] ? { ...byKind[0], weapon: "" } : totalOf(name, gearOf(name))],
    };
  });
  const initiative = combat.行動値.totals[0]!.value;

  const moveBases: Record<MoveName, number> = {
    簡易移動: 1,
    戦闘移動: Math.ceil((initiative + 5) / 3),
    全力移動: initiative + 5,
  };
  const moves = recordOf(moveNames, (name) => {
    const gear = bonusOf(items, name);
    return {
      base: moveBases[name],
      gear,
      value: moveBases[name] + gear + numberOf(sheet.moveExtra[name]),
    };
  });

  const creation = creationOf(sheet.regulation);
  const sumInSessions = (name: "exp" | "gold") =>
    sum(sheet.sessions.map((session) => evaluate(session[name], kamigakari.rounding) ?? 0));
  const gained = creation.exp + sumInSessions("exp");
  const spent = sum(levelCosts.slice(creation.level - 1, level - 1));
  const sessions = numberOf(sheet.regulation.gold) + sumInSessions("gold");
  const transactions = sumOfTransactions(sheet.transactions, kamigakari.rounding);

  return {
    level,
    abilities,
    lifeMultiplier,
    derived,
    combat,
    initiative,
    life: combat.生命力.totals[0]!.value,
    dice: recordOf(checkNames, (name) => abilities[abilityOfCheck[name]].dice),
    attacks: sheet.handItems.map((item) =>
      isWeapon(item) && isFilledHandItem(item) ? attackOf(item) : undefined,
    ),
    moves,
    attackBonuses: recordOf(attackBonusNames, (name) => bonusOf(items, name)),
    exp: { gained, spent, rest: gained - spent, next: levelCosts[level - 1] },
    gold: { sessions, transactions, total: sessions + transactions },
  };
}
