import { amountsOf } from "./piece";
import type { Piece } from "./piece";
import type { UnitStatus } from "./unit";

/** コマを、ココフォリアの盤面に貼れる文字にする。turn は行動順を決めるステータスで、値は数 */
export function ccfoliaText(piece: Piece, turn: UnitStatus): string {
  const { name, characterName, kana, url, introduction, colors, statuses, variables, palette } = piece;
  const names = [characterName, kana && `(${kana})`].filter((line) => line !== "");
  const others = statuses.filter(({ label }) => label !== turn.label);
  return JSON.stringify({
    kind: "character",
    data: {
      name,
      memo: [...names, ...introduction.lines].join("\n"),
      externalUrl: url,
      initiative: Number(turn.value),
      status: others.flatMap(({ label, value }) => {
        const amounts = amountsOf(value);
        return amounts ? [{ label, ...amounts }] : [];
      }),
      params: [...others.filter(({ value }) => !amountsOf(value)), ...variables],
      ...(colors[0] && { color: colors[0] }),
      commands: palette,
    },
  });
}
