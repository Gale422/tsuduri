import { expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { readSheet } from "../../../src/kamigakari/sheet";
import { readVisibility } from "../../../src/sheet/visibility";
import ImageBox from "../../../src/sheet/ImageBox.vue";
import { sentSheetOf } from "../../requests";
import { openPage } from "./page";
import type { Page } from "./page";

it("付けた画像を送って、どの欄に書いた値も、保存して開き直すと同じ欄に出る", async () => {
  type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  /** 書き換えられる欄。押すたびに行が増える「増」と、ファイルを選ぶ画像の欄と、中身でない削除の欄は除く */
  const fieldsOf = ({ page }: Page) =>
    page
      .findAll<Field>('main :is(input, select, textarea):not([aria-label="増"]), aside :is(input, select)')
      .map(({ element }) => element)
      .filter(
        (field) =>
          !field.matches(":disabled, #image *, #deletion *") &&
          !("readOnly" in field && field.readOnly),
      );
  const isChoice = (field: Field): field is HTMLInputElement =>
    field.type === "checkbox" || field.type === "radio";
  const valueOf = (field: Field) => (isChoice(field) ? field.checked : field.value);
  const valuesOf = (page: Page) => fieldsOf(page).map(valueOf);
  const sent: { path: string; sheet: ReturnType<typeof sentSheetOf> }[] = [];
  vi.spyOn(window, "fetch").mockImplementation(async (path, options) => {
    sent.push({ path: path as string, sheet: sentSheetOf(options) });
    return new Response(null, { status: 204 });
  });

  // 欄に書く数は、世界干渉LV の上限を超えるので断られる
  const refused = vi.spyOn(window, "alert").mockReturnValue();

  const page = openPage();
  await page.press("シートデザインカスタム");
  for (const row of ["称号", "所持品", "候補"]) await page.press(`${row}を追加`);

  const written = new Map<Field, string | boolean>();
  async function write(field: Field) {
    if (isChoice(field)) {
      field.click();
      await nextTick();
    } else {
      field.value = field instanceof HTMLSelectElement ? field.options[1]!.value : `${written.size}`;
      for (const type of ["input", "change"]) field.dispatchEvent(new Event(type, { bubbles: true }));
    }
    written.set(field, valueOf(field));
  }
  // 書いた値で増えた欄にも書く
  for (let rest = fieldsOf(page); rest.length > 0; ) {
    for (const field of rest) await write(field);
    await nextTick();
    rest = fieldsOf(page).filter((field) => !written.has(field));
  }
  const image = "data:image/webp;base64,AAAA";
  await page.page.getComponent(ImageBox).setValue(image);
  await page.save();
  expect(refused).toHaveBeenCalledExactlyOnceWith("世界干渉LVを21以上にはできません");
  // 選択ボタンは、同じ組の後のボタンに替わる
  const kept = [...written].filter(([field]) => field.type !== "radio");
  expect(kept.map(([field]) => valueOf(field))).toEqual(kept.map(([, value]) => value));
  const values = valuesOf(page);
  page.page.unmount();

  expect(sent.map(({ path }) => path)).toEqual(["/api/kamigakari/zZ9yX8"]);
  const { content, visibility, image: sentImage } = sent[0]!.sheet;
  expect(sentImage).toBe(image);
  const reopened = openPage({
    id: "aB3xY9",
    content: readSheet(content),
    visibility: readVisibility(visibility),
  });
  for (const name of ["シートデザインカスタム", "タレントの候補"]) await reopened.press(name);
  expect(valuesOf(reopened)).toEqual(values);
});
