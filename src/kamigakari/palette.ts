import { numberOf } from "../common/number-field-value";
import { joinFilled } from "../common/text";
import type { PaletteVariable } from "../sheet/palette";
import { weaponTextFieldsOf } from "./items";
import type { LabeledValue } from "./items";
import { isFilledEmotion } from "./sheet";
import type { HandItem, SheetContent, Talent } from "./sheet";
import { costTextOf } from "./talents";
import {
  abilityNames,
  attackNamesOf,
  combatNames,
  isCheckName,
  moveNames,
  singleTimings,
  unlimited,
} from "./terms";
import type { CheckName } from "./terms";
import type { Attack, CombatTotal, Totals } from "./totals";

/** コマに必ず出すステータスの値 */
export function fixedStatuses(sheet: SheetContent, totals: Totals): Record<string, string> {
  return {
    生命力: `${totals.life}/${totals.life}`,
    霊紋: "22/22",
    感情: `${sheet.emotions.filter(isFilledEmotion).length}/${sheet.emotions.length}`,
    行動値: String(totals.initiative),
  };
}

/** 総計を指す変数の名前 */
export const variableOf = ({ name, weapon }: CombatTotal) => `${weapon}${name}`;

/** チャットパレットで使える変数 */
export function paletteVariables(totals: Totals): PaletteVariable[] {
  const { level, abilities, combat, dice, moves } = totals;
  return [
    { name: "世界干渉LV", value: level },
    ...abilityNames.map((name) => ({ name, value: abilities[name].value })),
    { name: "主能力値", value: Math.max(...abilityNames.map((name) => abilities[name].value)) },
    ...abilityNames.flatMap((name) => [
      { name: `${name}判定`, value: abilities[name].check },
      { name: `${name}判定ダイス`, value: abilities[name].dice },
    ]),
    ...combatNames.flatMap((name) => [
      ...combat[name].totals.map((total) => ({ name: variableOf(total), value: total.value })),
      ...(isCheckName(name) ? [{ name: `${name}ダイス`, value: dice[name] }] : []),
    ]),
    ...moveNames.map((name) => ({ name, value: moves[name].value })),
  ];
}

/** 能動判定に使う戦闘値の名前 */
const activeCheckNames = ["命中", "発動"] as const satisfies readonly CheckName[];
/** 受動判定に使う戦闘値の名前。達成値が目標値と同じなら失敗する */
const passiveCheckNames = ["回避", "抵抗", "看破"] as const satisfies readonly CheckName[];

/** ダメージに使う戦闘値が表すダメージの種類 */
const damageKindOf = { 物D: "物理ダメージ", 魔D: "魔法ダメージ" } as const;

/** 戦闘の判定の行。value は達成値に足す値か、「{変数の名前}」 */
const checkLine = (name: CheckName, value: string | number, comparison: string, note: string) =>
  `{${name}ダイス}D6+${value}${comparison} 【${name}】判定${note}`;

/** ダメージの行。「*」の前にランク、後ろに出目を書き入れて使う。value は足す値か、「{変数の名前}」 */
const damageLine = (name: keyof typeof damageKindOf, value: string | number, note: string) =>
  `C(*+${value}) ${damageKindOf[name]}${note}`;

/** 総計を指す変数を値として渡して、総計ごとに行を作る。武器の種別で総計が分かれる時は、note に種別を書く */
const linesOfTotals = (
  totals: readonly CombatTotal[],
  lineOf: (value: string, note: string) => string,
) =>
  totals.map((total) =>
    lineOf(`{${variableOf(total)}}`, total.weapon === "" ? "" : `（${total.weapon}）`),
  );

/** 項目名の付いた値を「[項目名:値]」の形で並べる。空の値は書かない */
const labeledTexts = (values: readonly LabeledValue[]) =>
  values
    .filter(({ value }) => value !== "")
    .map(({ label, value }) => `[${label}:${value}]`)
    .join("");

/** 受けたダメージを減らす行。最初の「-」の前にダメージを書き入れて使う */
const receivedDamageLines = [
  { guard: "装甲", kind: damageKindOf.物D },
  { guard: "結界", kind: damageKindOf.魔D },
].flatMap(({ guard, kind }) => [
  `C(-{${guard}}) 受ける${kind}`,
  `C((-{${guard}})/2U) 受ける${kind}（半減）`,
]);

/** 1 つの武器の行。値は、その武器だけを装備した時のもの */
function weaponLines(item: HandItem, { kind, alone }: Attack): string[] {
  const { check, damage } = attackNamesOf[kind];
  const note = ` ${item.name}`;
  return [
    `${item.name}${labeledTexts(weaponTextFieldsOf(item, kind))}`,
    checkLine(check, alone.check.value, ">=?", note),
    damageLine(damage, alone.damage.value, note),
  ];
}

/** 1 つのタレントの行 */
const talentLine = (talent: Talent) => {
  const { name, timing, range, target, limit, effect } = talent;
  const texts = labeledTexts([
    { label: "タイミング", value: timing },
    { label: "距離", value: range },
    { label: "対象", value: target },
    { label: "コスト", value: costTextOf(talent) },
    { label: "制限", value: limit === unlimited ? "" : limit },
  ]);
  return joinFilled([`≪${name}≫${texts}`, effect], " ");
};

/** talents を、タイミングごとの小見出しに分けた行。「／」でつないだタイミングは、それぞれの小見出しに並べる */
function talentLines(talents: readonly Talent[]): string[] {
  const others = "その他";
  const headings: string[] = [...singleTimings, others];
  const headingsOf = ({ timing }: Talent) =>
    timing.split("／").map((part) => (headings.includes(part) ? part : others));
  return headings.flatMap((heading) => {
    const lines = talents.filter((talent) => headingsOf(talent).includes(heading)).map(talentLine);
    return lines.length > 0 ? [`■【${heading}】`, ...lines] : [];
  });
}

/** チャットパレットのプリセット。変数のある値は、値の代わりに変数の名前を書く */
export function presetPalette(sheet: SheetContent, { combat, attacks }: Totals): string {
  const sections: Record<string, string[]> = {
    判定: abilityNames.map((name) => `{${name}判定ダイス}D6+{${name}判定}>=? 【${name}】判定`),
    受動判定: [
      ...passiveCheckNames.flatMap((name) =>
        linesOfTotals(combat[name].totals, (value, note) => checkLine(name, value, ">?", note)),
      ),
      ...receivedDamageLines,
    ],
    能動判定: [
      ...activeCheckNames.flatMap((name) =>
        linesOfTotals(combat[name].totals, (value, note) => checkLine(name, value, ">=?", note)),
      ),
      ...(["物D", "魔D"] as const).flatMap((name) =>
        linesOfTotals(combat[name].totals, (value, note) => damageLine(name, value, note)),
      ),
    ],
    武器: sheet.handItems.flatMap((item, index) => {
      const attack = attacks[index];
      return attack && item.name !== "" ? weaponLines(item, attack) : [];
    }),
    霊力と霊紋: [
      `${numberOf(sheet.spiritLimit)}B6 霊力回復`,
      "1D6 物理超越のコスト（上限3D）",
      "2D6 生命燃焼のコスト（生命力は{体力}になる）",
      "2D6 概念破壊のコスト",
      "1D6 概念破壊の上昇ランク",
    ],
    タレント: talentLines(
      sheet.talentFrames.flatMap(({ talents }) => talents).filter(({ name }) => name !== ""),
    ),
    表: ["ET 感情表", "RT 霊紋消費の代償表"],
  };
  return Object.entries(sections)
    .filter(([, lines]) => lines.length > 0)
    .map(([title, lines]) => [`◆${title}`, ...lines].join("\n"))
    .join("\n\n");
}
