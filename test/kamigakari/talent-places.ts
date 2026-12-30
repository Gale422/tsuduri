import { emptyTalent } from "../../src/kamigakari/sheet";
import type { TalentPlace } from "../../src/kamigakari/sheet";

/** 名称が name のタレント 1 つを置いた場所 */
export const placeOf = (name: string): TalentPlace => ({ talents: [{ ...emptyTalent(), name }] });
