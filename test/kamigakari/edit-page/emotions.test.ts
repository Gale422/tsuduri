import { describe, expect, it, vi } from "vitest";
import { openPage } from "./page";

const numbers = [1, 2, 3, 4, 5, 6, 7];

it("相手と感情の欄に、行ごとのプレースホルダーを出す", () => {
  const { field } = openPage();
  const placeholders = numbers.map((number) =>
    ["相手", "感情"].map((column) => field(`感情${number}の${column}`).attributes("placeholder")),
  );
  expect(placeholders).toEqual([
    ["作成時に決めた相手", "相手への感情"],
    ["同じセッションのPC", "PCへの感情"],
    ["ハンドアウトの相手", "指定か自由"],
    ...Array(4).fill(["セッション中の相手", "相手への感情"]),
  ]);
});

describe("「②以降をリセット」", () => {
  /** written の「1相手」の形の欄に、その文字を書いてからボタンを押した後の、確かめた回数と、値の残った欄 */
  async function reset(written: string[], answer = true) {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(answer);
    const { press, values, write } = openPage();
    const nameOf = (place: string) => `感情${place[0]}の${place.slice(1)}`;
    for (const place of written) await write(nameOf(place), place);
    await press("②以降をリセット");
    const places = numbers.flatMap((number) => [`${number}相手`, `${number}感情`]);
    const left = places.filter((place) => values(nameOf(place))[0] !== "");
    return { asked: confirm.mock.calls.length, left };
  }

  it.each([
    { written: ["1相手", "1感情", "2相手", "3感情", "7相手", "7感情"], asked: 1, left: ["1相手", "1感情"] },
    { written: ["7感情"], asked: 1, left: [] },
    { written: ["1相手", "1感情"], asked: 0, left: ["1相手", "1感情"] },
    { written: [], asked: 0, left: [] },
  ])("$written に書いて押すと、$asked 回確かめて $left だけが残る", async ({ written, asked, left }) => {
    expect(await reset(written)).toEqual({ asked, left });
  });

  it("確かめて断ると、何も消さない", async () => {
    const written = ["1相手", "2感情", "7相手"];
    expect(await reset(written, false)).toEqual({ asked: 1, left: written });
  });
});
