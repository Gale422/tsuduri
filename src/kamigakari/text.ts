import { joinFilled } from "../common/text";
import { calculationTableOf } from "../sheet/calculation";
import { rowText, sectionText, tableText } from "../sheet/table";
import {
  abilityColumnsOf,
  attackBonusColumnsOf,
  attackBonusTitle,
  derivedColumnsOf,
  moveColumnsOf,
} from "./ability-columns";
import { boxTitles } from "./boxes";
import { combatRowsOf } from "./combat-rows";
import { shownAccessoryOf, shownArmorOf, shownHandItemOf } from "./items";
import type { LabeledValue, ShownItem } from "./items";
import type { SheetContent, TalentFrame } from "./sheet";
import { costLinesOf, frameNameOf } from "./talents";
import { abilityNames, attackKinds, combatNames, derivedNames, moveNames } from "./terms";
import { totalsOf } from "./totals";
import type { Totals } from "./totals";
import { filledSheet } from "./view/shown-sheet";
import {
  belongingTablesOf,
  connectionTableOf,
  emotionTableOf,
  goldOf,
  lifePathTableOf,
  profileOf,
  progressOf,
  titleTableOf,
} from "./view/tables";

/** 項目名の付いた値を 1 行にする */
const line = (label: string, value: string | number) => `${label}：${value}`;

/** 見出しの下に texts を並べる。1 つもなければ「なし」と書く */
const listText = (title: string, texts: readonly string[]) =>
  sectionText(title, ...(texts.length > 0 ? texts : ["なし"]));

/** 戦闘値と総計の表 */
const combatText = (sheet: SheetContent, totals: Totals) =>
  tableText({
    columns: combatNames,
    rows: combatRowsOf(sheet, totals).map(({ head, cellsOf }) => ({
      name: head,
      values: combatNames.map((name) =>
        cellsOf(name)
          .map(({ weapon = "", value }) => `${weapon}${value}`)
          .join("・"),
      ),
    })),
  });

/** 項目名の付いた値を 1 行にする。空の値は空の文字列 */
const filledLine = ({ label, value }: LabeledValue) => (value === "" ? "" : line(label, value));

/** 空でない値だけを 1 行に並べる */
const filledRow = (...values: string[]) => rowText(values.filter((value) => value !== ""));

/** 装備品を、追加効果を 1 行ずつ続けた文字にする */
const itemText = ({ name, equipped, kind = "", fields, effects }: ShownItem) =>
  [
    filledRow(name, kind, ...fields.map(filledLine), equipped ? "" : "未装備"),
    ...effects.map((effect) => {
      const title = joinFilled([effect.name, effect.description], "：");
      const values = [...effect.bonuses, ...effect.fields].map(filledLine);
      return `　${filledRow(title, ...values)}`;
    }),
  ].join("\n");

/** タレントの表 */
const talentText = (frames: readonly TalentFrame[]) =>
  tableText({
    columns: ["名称", "タイミング", "距離", "対象", "コスト", "制限", "取得元", "参照", "効果"],
    rows: frames.flatMap((frame) =>
      frame.talents.map((talent, index) => ({
        name: index === 0 ? frameNameOf(frame) : "┗",
        values: [
          `${talent.mark === "無印" ? "" : talent.mark}${talent.name}`,
          talent.timing,
          talent.range,
          talent.target,
          joinFilled(costLinesOf(talent), " "),
          talent.limit,
          talent.source,
          talent.reference,
          talent.effect,
        ],
      })),
    ),
  });

/** シートをテキスト形式の文にする。履歴は含めない */
export function sheetTextOf(content: SheetContent): string {
  const sheet = filledSheet(content);
  const totals = totalsOf(sheet);
  const items = [
    ...sheet.handItems.map(shownHandItemOf),
    ...sheet.armors.map(shownArmorOf),
    ...sheet.accessories.map(shownAccessoryOf),
  ];
  return [
    [
      line("キャラクター名", sheet.name),
      line("ふりがな", sheet.kana),
      line("二つ名", sheet.epithet),
      ...profileOf(sheet).map(({ label, text }) => line(label, text)),
      ...Object.entries(progressOf(totals)).map(([label, value]) => line(label, value)),
    ].join("\n"),
    sectionText(boxTitles.titles, tableText(titleTableOf(sheet))),
    sectionText(
      boxTitles.abilities,
      tableText(calculationTableOf(abilityNames, abilityColumnsOf(sheet, totals))),
      "",
      tableText(calculationTableOf(derivedNames, derivedColumnsOf(sheet, totals))),
      ...(sheet.lifeMultiplier.changed ? [line("生命力のLVの倍率", totals.lifeMultiplier)] : []),
      line("霊力の上限", sheet.spiritLimit),
      "",
      tableText(calculationTableOf(moveNames, moveColumnsOf(sheet, totals))),
      "",
      attackBonusTitle,
      tableText(calculationTableOf(attackKinds, attackBonusColumnsOf(totals))),
      "",
      combatText(sheet, totals),
    ),
    listText(boxTitles.equipment, [
      ...(sheet.equipsMultipleWeapons ? ["武器を2つ以上装備できるタレントを取得済み"] : []),
      ...items.map(itemText),
    ]),
    sectionText(boxTitles["life-path"], tableText(lifePathTableOf(sheet))),
    sectionText("タレント", talentText(sheet.talentFrames)),
    sectionText(boxTitles.gold, `${goldOf(sheet, totals)}G`),
    listText(
      boxTitles.belongings,
      belongingTablesOf(sheet).map(({ kind, table }) => `［${kind}］\n${tableText(table)}`),
    ),
    sectionText(boxTitles.emotions, tableText(emotionTableOf(sheet))),
    sectionText(boxTitles.connections, tableText(connectionTableOf(sheet))),
    sectionText(boxTitles.memo, sheet.memo),
  ].join("\n\n");
}
