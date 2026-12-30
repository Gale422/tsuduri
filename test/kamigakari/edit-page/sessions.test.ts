import { expect, it } from "vitest";
import { openPage } from "./page";

it("作成レギュレーションの経験値と所持金を写して取得総計に足す", async () => {
  const { field, texts, write } = openPage();
  await field("経験値式").setValue();
  const rows = () => texts("#sessions .fixed");
  const before = rows();
  await write("作成時の経験値", "100");
  await write("作成時の所持金", "3000");
  await write("セッションの経験値", "100+20*2");
  await write("セッションの G", "1000", 1);
  expect([before, rows()]).toEqual([
    ["キャラクター作成経験値0G5,000", "取得総計経験値0G5,000"],
    ["キャラクター作成経験値100G3,000", "取得総計経験値240G4,000"],
  ]);
});

it("記入例と注記を出す", () => {
  const { texts } = openPage();
  expect([texts("#sessions .example .labeled"), texts("#sessions .note")]).toEqual([
    [
      "日付2026-01-01",
      "タイトル第一話「記入例」",
      "経験値100+20",
      "G1000",
      "GMサンプルさん",
      "参加者参加者",
    ],
    ["『経験値』欄と『G』欄は100+20など四則演算が有効です。"],
  ]);
});
