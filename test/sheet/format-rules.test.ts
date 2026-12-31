import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import { formattedLine, formattedText } from "../../src/sheet/formatting";
import FormatRules from "../../src/sheet/FormatRules.vue";

/** 書式の説明のうち、list 番目の組の、書式の名前と書き方の例 */
function rulesIn(list: number) {
  const page = mount(FormatRules, { props: { multilineFields: [] } });
  const [names, examples] = ["dt", "code"].map((selector) =>
    page.findAll("dl")[list]!.findAll(selector).map(({ element }) => element.textContent),
  );
  return names!.map((name, index) => ({
    name,
    example: examples![index]!.replace("(URL)", "(https://example.com/)").replace("シートの ID", "aB3xY9"),
  }));
}

/** 書式のない文字として、行ごとに改行した 1 つの段落 */
function plainParagraph(text: string) {
  const lines = text.split("\n").map((line) => line.trim());
  const lineBreak = { tag: "br", attrs: {}, children: [] };
  return { tag: "p", attrs: {}, children: lines.flatMap((line) => [lineBreak, line]).slice(1) };
}

it.each(rulesIn(0))("どの文字の欄でも、$name の例は書式を変換して出る", ({ example }) => {
  expect(formattedLine(example)).not.toEqual([example]);
});

it("書式のない複数行の文字は、1 つの段落で出る", () => {
  const { body } = formattedText("文字\n  続き", Math.ceil);
  expect(body).toEqual([plainParagraph("文字\n  続き")]);
});

it.each([...rulesIn(1), ...rulesIn(2)])("複数行の欄で、$name の例は書式を変換して出る", ({ example }) => {
  expect(formattedText(example, Math.ceil).body).not.toEqual([plainParagraph(example)]);
});

it("仕様書にある書き方を、全部の例のどれかの行に載せる", () => {
  const lines = [0, 1, 2].flatMap(rulesIn).flatMap(({ example }) => example.split("\n"));
  expect(lines).toEqual(
    expect.arrayContaining([
      ...["**文字**", "*文字*", "[文字](https://example.com/)", "`文字`", "\\*文字\\*"],
      ...["~~文字~~", "__文字__", "|文字《もじ》", "《《文字》》", "{{文字}}"],
      ...["[文字#aB3xY9]", "https://example.com/"],
      ...["# 見出し", "## 見出し", "### 見出し", "#### 見出し", "- 項目", "1. 項目", "> 文字", "---", "```"],
      ...["|セル|セル|", "|---|:-:|--:|", "LEFT:", "CENTER:", "RIGHT:", ":項目|説明"],
      ...["[>]項目名", "[v]項目名", "[---]", "[>]# 見出し", "//この行は表示されません", "1行目\\\\"],
      ...["* * * *", "- - - -", "@[5-1]"],
    ]),
  );
});

it("複数行の書式を使える欄の名前を並べる", () => {
  const page = mount(FormatRules, { props: { multilineFields: ["メモ", "履歴"] } });
  expect(page.get("p").text()).toContain("有効な欄：メモ／履歴");
});
