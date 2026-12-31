import { evaluate } from "../common/expression";
import { isSame, moveRow } from "../common/rows";
import { joinFilled } from "../common/text";
import { kamigakari } from "./game";
import type { OfficialLatentTrait } from "./official";
import { emptyPlace, emptyTalent, titlesOf, titleText } from "./sheet";
import type {
  AcquiredTitle,
  SheetContent,
  Talent,
  TalentFrame,
  TalentFrameKind,
  TalentPlace,
} from "./sheet";
import { highTalentInterval, levelName } from "./terms";
import type { talentRanges, talentTargets, talentTimings } from "./terms";

/** talents の中に、空でないタレントがあるか */
export function hasFilledTalent(talents: readonly Talent[]): boolean {
  return talents.some((talent) => !isSame(talent, emptyTalent()));
}

/** 空のタレント 1 つだけが置いてあるか */
function isEmptyPlace({ talents }: TalentPlace): boolean {
  return isSame(talents, emptyPlace().talents);
}

/** コストの欄に出す行。1 行目は元のコストで、変更した後のコストを続けて書く。どちらも書いていなければ空の行にする */
export const costLinesOf = ({
  cost,
  changedCosts,
  alternativeCosts,
  paidCounts,
}: Talent): string[] => [
  joinFilled([cost, ...changedCosts], " → "),
  ...alternativeCosts.filter((each) => each !== "").map((each) => `代替 ${each}`),
  ...paidCounts.filter((paid) => paid !== "").map((paid) => `消費済み ${paid}個`),
];

/** コストの欄に出す行を、1 行につないだもの */
export const costTextOf = (talent: Talent): string => joinFilled(costLinesOf(talent), " ");

/** 潜在特性を 1 つずつ置いた、作成時の枠を作る */
export const latentFramesOf = (traits: readonly OfficialLatentTrait[]): TalentFrame[] =>
  traits.map((trait) => ({ level: 1, kind: "潜在", talents: [{ ...emptyTalent(), ...trait }] }));

/** 2 つの場所の中身を入れ替える */
function swap(a: TalentPlace, b: TalentPlace) {
  [a.talents, b.talents] = [b.talents, a.talents];
}

/** places の from の中身を to へ移し、間の中身を from の側へ 1 つずつずらす */
function shift(places: readonly TalentPlace[], from: TalentPlace, to: TalentPlace) {
  const contents = places.map(({ talents }) => talents);
  moveRow(contents, places.indexOf(from), places.indexOf(to));
  for (const [index, place] of places.entries()) place.talents = contents[index]!;
}

/**
 * 枠か候補の source のタレントを、枠か候補の target へ動かす。
 * 候補どうしは行ごと並べ替える。空でない枠へ同じ種類の枠から動かす時は、間のタレントをずらす。
 * どちらでもなければ、2 つの場所の中身を入れ替える。
 * 枠と候補の間で動かして、中身のあった候補が空になったら、その候補を消す
 */
export function moveTalents(
  { talentFrames, talentCandidates }: Pick<SheetContent, "talentFrames" | "talentCandidates">,
  source: TalentPlace,
  target: TalentPlace,
) {
  const from = talentCandidates.indexOf(source);
  const to = talentCandidates.indexOf(target);
  if (from >= 0 && to >= 0) return moveRow(talentCandidates, from, to);

  const candidate = talentCandidates[Math.max(from, to)];
  const wasFilled = candidate !== undefined && !isEmptyPlace(candidate);
  const targetKind = talentFrames.find((frame) => frame === target)?.kind;
  const sameKind: TalentPlace[] = talentFrames.filter(({ kind }) => kind === targetKind);
  if (sameKind.includes(source) && !isEmptyPlace(target)) shift(sameKind, source, target);
  else swap(source, target);

  if (wasFilled && isEmptyPlace(candidate)) {
    talentCandidates.splice(talentCandidates.indexOf(candidate), 1);
  }
}

/** 枠のタレントを最後の候補に出して、枠を空にする。空の枠なら何もしない */
export function setAside(candidates: TalentPlace[], frame: TalentPlace) {
  if (isEmptyPlace(frame)) return;
  candidates.push({ talents: frame.talents });
  frame.talents = emptyPlace().talents;
}

/** 空の距離と対象を埋めるタイミング */
const always: (typeof talentTimings)[number] = "常時";
/** 空の距離と対象に入れる語 */
const self: (typeof talentRanges)[number] & (typeof talentTargets)[number] = "使用者";

/** タイミングを替える。「常時」に替える時は、空の距離と対象を「使用者」にする */
export function changeTiming(talent: Talent, timing: string) {
  talent.timing = timing;
  if (timing !== always) return;
  talent.range ||= self;
  talent.target ||= self;
}

/** 高位タレントの取得元に書く語 */
const highTalentSource = "高位";

/** frame に高位タレントを置けるか。枠に置かないタレントは、どれでも高位タレントにできる */
function takesHighTalent(frame: TalentFrame | undefined): boolean {
  if (!frame) return true;
  const { kind, level } = frame;
  return level % highTalentInterval === 0 && (kind === "選択" || kind === "自動");
}

/** talent が、置いた frame では取得できない高位タレントか */
export function isMisplaced(frame: TalentFrame | undefined, talent: Talent): boolean {
  return talent.source === highTalentSource && !takesHighTalent(frame);
}

/**
 * 高位タレントで取得した称号が、frame を取得した世界干渉LV の時にあるか。
 * 取得した世界干渉LV が 1 以上の数として読めない称号は、ないものとする
 */
function isAcquiredBy({ level: text }: AcquiredTitle, frame: TalentFrame): boolean {
  const level = evaluate(text, kamigakari.rounding) ?? 0;
  return level >= 1 && level <= frame.level;
}

/** タレントの取得元になりうるもの。frame があれば、その枠を取得した世界干渉LV で選べるものだけにする */
export function sourcesOf(
  { mainTitle, subTitle, acquiredTitles }: SheetContent,
  frame: TalentFrame | undefined,
): string[] {
  const titles = titlesOf({
    mainTitle,
    subTitle,
    acquiredTitles: acquiredTitles.filter((title) => !frame || isAcquiredBy(title, frame)),
  });
  return [
    ...new Set([
      "種族",
      "共通種族",
      ...titles.map(titleText),
      "共通",
      ...(takesHighTalent(frame) ? [highTalentSource] : []),
    ]),
  ];
}

const frameKindNames: Record<TalentFrameKind, string> = {
  潜在: "潜在特性",
  種族: "種族タレント",
  自動: "自動で取得するタレント",
  選択: "選んで取得するタレント",
};

/** 枠を、取得した世界干渉LV と種類で表す名前 */
export function frameNameOf({ kind, level }: TalentFrame): string {
  return `${levelName(level)}の${frameKindNames[kind]}`;
}
