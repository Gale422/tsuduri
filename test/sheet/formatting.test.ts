import { expect, it } from "vitest";
import type { MarkupNode } from "../../src/common/markdown";
import {
  formattedLine,
  formattedText,
  hasContent,
  plainText,
  rubiedLine,
  undecoratedLine,
  unlinkedLine,
} from "../../src/sheet/formatting";
import { replaceComments } from "../../src/sheet/source-marks";

/** 入れ子を HTML の文字にする。空の属性と、1 つ分だけのセルのつなぎは省く */
function html(nodes: readonly MarkupNode[]): string {
  return nodes
    .map((node) => {
      if (typeof node === "string") return node.replaceAll("<", "&lt;");
      const attrs = Object.entries(node.attrs)
        .filter(([name, value]) => name === "open" || (value !== "" && value !== "1"))
        .map(([name, value]) => ` ${name}="${value}"`);
      const start = `<${node.tag}${attrs.join("")}>`;
      return /^(?:br|hr|col)$/.test(node.tag)
        ? start
        : `${start}${html(node.children)}</${node.tag}>`;
    })
    .join("");
}

/** どの文字の欄でも使える書式 */
const lineCases = [
  { title: "太字", text: "**文字**の後", marked: "<strong>文字</strong>の後", plain: "文字の後" },
  {
    title: "記号の隣の太字",
    text: "**《両手利き》**を取得",
    marked: "<strong>《両手利き》</strong>を取得",
    plain: "《両手利き》を取得",
  },
  { title: "斜体", text: "前*文字*後", marked: "前<em>文字</em>後", plain: "前文字後" },
  {
    title: "記号の隣の斜体",
    text: "*《両手利き》*を取得",
    marked: "<em>《両手利き》</em>を取得",
    plain: "《両手利き》を取得",
  },
  { title: "打消線", text: "前~~文字~~後", marked: "前<s>文字</s>後", plain: "前文字後" },
  {
    title: "記号の隣の打消線",
    text: "~~《両手利き》~~を取得",
    marked: "<s>《両手利き》</s>を取得",
    plain: "《両手利き》を取得",
  },
  { title: "下線", text: "前__文字__後", marked: "前<u>文字</u>後", plain: "前文字後" },
  {
    title: "ルビ",
    text: "|封神《ほうしん》の子",
    marked: "<ruby>封神<rt>ほうしん</rt></ruby>の子",
    plain: "封神の子",
  },
  {
    title: "傍点",
    text: "《《文字》》の後",
    marked: '<span class="dots">文字</span>の後',
    plain: "文字の後",
  },
  {
    title: "透明",
    text: "{{文字}}の後",
    marked: '<span class="transparent">文字</span>の後',
    plain: "文字の後",
  },
  {
    title: "リンク",
    text: "[文字](https://example.com/)の後",
    marked: '<a href="https://example.com/" target="_blank">文字</a>の後',
    plain: "文字の後",
  },
  {
    title: "別のシートへのリンク",
    text: "[友人#aB3xY9]の後",
    marked: '<a href="./aB3xY9">友人</a>の後',
    plain: "友人の後",
  },
  {
    title: "名前に [ ] のある、別のシートへのリンク",
    text: "[[改]友人[改]#aB3xY9]の後",
    marked: '<a href="./aB3xY9">[改]友人[改]</a>の後',
    plain: "[改]友人[改]の後",
  },
  {
    title: "書いたままの URL",
    text: "https://example.com/a の後",
    marked: '<a href="https://example.com/a" target="_blank">https://example.com/a</a> の後',
    plain: "https://example.com/a の後",
  },
  {
    title: "書式を変換しない文字",
    text: "`**文字**`の後",
    marked: "<code>**文字**</code>の後",
    plain: "**文字**の後",
  },
  {
    title: "前に「\\」を書いた記号",
    text: "\\*文字\\* \\|字《じ》 \\《《字》》",
    marked: "*文字* |字《じ》 《《字》》",
    plain: "*文字* |字《じ》 《《字》》",
  },
  {
    title: "書式の中の書式",
    text: "__下線と**太字**と|力《ちから》__",
    marked: "<u>下線と<strong>太字</strong>と<ruby>力<rt>ちから</rt></ruby></u>",
    plain: "下線と太字と力",
  },
];

/** 複数行の欄だけで使える書式 */
const blockCases = [
  {
    title: "4 段の見出し",
    text: "## 中\n### 小\n#### 4 段目\n文",
    marked: "<h4>中</h4><h5>小</h5><h6>4 段目</h6><p>文</p>",
  },
  {
    title: "箇条書き",
    text: "文\n- 一\n  - 子\n- 二",
    marked: "<p>文</p><ul><li>一<ul><li>子</li></ul></li><li>二</li></ul>",
  },
  {
    title: "番号付きの箇条書き",
    text: "1. 一\n2. 二",
    marked: "<ol><li>一</li><li>二</li></ol>",
  },
  {
    title: "引用",
    text: "文\n> 一\n> - 二\n---",
    marked:
      '<p>文</p><blockquote><p>一</p><ul><li>二</li></ul></blockquote><hr class="solid">',
  },
  {
    title: "横罫線",
    text: "文\n---\n* * * *\n- - - -\n文",
    marked: '<p>文</p><hr class="solid"><hr class="dotted"><hr class="dashed"><p>文</p>',
  },
  {
    title: "変換しない複数の行",
    text: "```\n**一**\\\\\n//二\n\n|三|\n```\n文",
    marked: "<pre>**一**\\\\\n//二\n\n|三|</pre><p>文</p>",
  },
  {
    title: "寄せ",
    text: "文\nLEFT:左\nCENTER:\n中央\n続き\nRIGHT:右\n## 見出し\n文",
    marked:
      '<p>文</p><div class="left"><p>左</p></div>' +
      '<div class="center"><p>中央<br>続き</p></div>' +
      '<div class="right"><p>右</p></div><h4>見出し</h4><p>文</p>',
  },
  {
    title: "寄せの続く箇条書きと引用と変換しない複数の行",
    text: "CENTER:一\n- 二\n  ## 三\n\n四\n> 五\n\n```\n六\n```\n七",
    marked:
      '<div class="center"><p>一</p><ul><li>二<h4>三</h4></li></ul>' +
      '<p style="margin-top: 1lh;">四</p><blockquote><p>五</p></blockquote>' +
      '<pre style="margin-top: 1lh;">六</pre><p>七</p></div>',
  },
  ...[
    { end: "LEFT:二", marked: '<div class="left"><p>二</p></div>' },
    { end: "## 二", marked: "<h4>二</h4>" },
    { end: "---", marked: '<hr class="solid">' },
    { end: "* * * *", marked: '<hr class="dotted">' },
    { end: "- - - -", marked: '<hr class="dashed">' },
    {
      end: "|二|",
      marked: '<div class="table"><table><tbody><tr><td>二</td></tr></tbody></table></div>',
    },
    { end: ":二|三", marked: "<dl><dt>二</dt><dd>三</dd></dl>" },
    {
      end: "[>]二\n三\n[---]",
      marked: "<details><summary>二</summary><div><p>三</p></div></details>",
    },
  ].map(({ end, marked }) => ({
    title: `寄せの終わる「${end}」`,
    text: `CENTER:一\n${end}`,
    marked: `<div class="center"><p>一</p></div>${marked}`,
  })),
  {
    title: "引用と折り畳みの中だけの寄せ",
    text: "> CENTER:一\n> - 二\n\n[>]三\nRIGHT:四\n[---]\n五",
    marked:
      '<blockquote><div class="center"><p>一</p><ul><li>二</li></ul></div></blockquote>' +
      '<details style="margin-top: 1lh;"><summary>三</summary>' +
      '<div><div class="right"><p>四</p></div></div></details><p>五</p>',
  },
  {
    title: "小文字の寄せの印",
    text: "center:一",
    marked: '<div class="center"><p>一</p></div>',
  },
  {
    title: "寄せの印の後ろの見出しの印",
    text: "CENTER:## 一",
    marked: '<div class="center"><p>## 一</p></div>',
  },
  {
    title: "定義リスト",
    text: ":一|説明\n:|続き\n:二|**太字**",
    marked: "<dl><dt>一</dt><dd>説明<br>続き</dd><dt>二</dt><dd><strong>太字</strong></dd></dl>",
  },
  {
    title: "折り畳み",
    text: "[>]一\n内容\n[---]\n[v]\n内容\n[---]\n文",
    marked:
      "<details><summary>一</summary><div><p>内容</p></div></details>" +
      '<details open=""><summary>詳細</summary><div><p>内容</p></div></details><p>文</p>',
  },
  ...["v", "V", "ｖ", "Ｖ"].map((mark) => ({
    title: `「[${mark}]」の開いた折り畳み`,
    text: `[${mark}]一\n内容\n[---]`,
    marked: '<details open=""><summary>一</summary><div><p>内容</p></div></details>',
  })),
  {
    title: "折り畳みの中の折り畳みと閉じ忘れ",
    text: "[>]一\n[>]## 二\n内容\n[---]\n続き",
    marked:
      "<details><summary>一</summary><div><details><summary><h4>二</h4></summary>" +
      "<div><p>内容</p></div></details><p>続き</p></div></details>",
  },
  {
    title: "コメントアウト",
    text: "前\n//消える\n後\n|一|\n//消える\n|二|\n```\n//残る\n```",
    marked:
      '<p>前</p><p style="margin-top: 1lh;">後</p>' +
      '<div class="table"><table><tbody><tr><td>一</td></tr></tbody></table></div>' +
      '<div class="table" style="margin-top: 1lh;"><table><tbody><tr><td>二</td></tr></tbody></table></div>' +
      "<pre>//残る</pre>",
  },
  {
    title: "閉じ忘れた、変換しない複数の行",
    text: "```\n一\n//残る",
    marked: "<pre>一\n//残る</pre>",
  },
  { title: "始まりだけの、変換しない複数の行", text: "一\n```", marked: "<p>一</p><pre></pre>" },
  {
    title: "変換しない複数の行の前と終わりの、行末の「\\\\」",
    text: "一\\\\\n```\n//残る\\\\\n```\n//消える\n後",
    marked: '<p>一\\</p><pre>//残る\\\\</pre><p style="margin-top: 1lh;">後</p>',
  },
  {
    title: "変換しない複数の行の中の、引用の中の「```」",
    text: "```\n> ```\n//残る\n```\n//消える\n後",
    marked: '<pre>> ```\n//残る</pre><p style="margin-top: 1lh;">後</p>',
  },
  {
    title: "折り畳みの中の、変換しない複数の行",
    text: "[>]一\n```\n[---]\n//残る\n```\n[---]\n//消える\n後",
    marked:
      "<details><summary>一</summary><div><pre>[---]\n//残る</pre></div></details>" +
      '<p style="margin-top: 1lh;">後</p>',
  },
  {
    title: "箇条書きの中の、変換しない複数の行",
    text: "- ```\n  **一**\n    二\n  ```\n//消える\n後",
    marked: '<ul><li><pre>**一**\n  二</pre></li></ul><p style="margin-top: 1lh;">後</p>',
  },
  {
    title: "引用の中の、閉じ忘れた、変換しない複数の行",
    text: "> ```\n> **一**\n//消える\n後",
    marked:
      '<blockquote><pre>**一**</pre></blockquote><p style="margin-top: 1lh;">後</p>',
  },
  {
    title: "後ろの「```」の前に空白のある、変換しない複数の行",
    text: "```\n一\n ```\n//消える\n[>]二\n```\n[---]\n   ````\n[---]\n//消える\n後",
    marked:
      '<pre>一</pre><details style="margin-top: 1lh;"><summary>二</summary>' +
      '<div><pre>[---]</pre></div></details><p style="margin-top: 1lh;">後</p>',
  },
  {
    title: "前の「```」の前に空白のある行",
    text: " ```\n一\n```\n//残る",
    marked: "<p>```<br>一</p><pre>//残る</pre>",
  },
  {
    title: "行を分けない改行文字のあるコメントアウト",
    text: "//消える\u2028消える\n後\u2028//残る",
    marked: '<p style="margin-top: 1lh;">後\u2028//残る</p>',
  },
  {
    title: "字下げした「```」",
    text: "    ```\n一\n    ```\n//消える\n後",
    marked: '<p><code>一    </code></p><p style="margin-top: 1lh;">後</p>',
  },
  {
    title: "見出しと表のセルの中の改行",
    text: "## 一\\\\\n二\n|三\\\\\n四|五|",
    marked:
      '<h4>一<br>二</h4><div class="table"><table><tbody>' +
      "<tr><td>三<br>四</td><td>五</td></tr></tbody></table></div>",
  },
  {
    title: "書式を変換しない文字の中の改行",
    text: "`一\\\\\n二\n三`",
    marked: "<p><code>一\\\\\n二 三</code></p>",
  },
  {
    title: "枠に入れて出す文字",
    text: "@[文字]と@[5-1]と@[2*3+4]と@[5]と@[1/0]",
    marked: `<p>${["文字", "5-1＝4", "2*3+4＝10", "5", "1/0"]
      .map((text) => `<span class="framed">${text}</span>`)
      .join("と")}</p>`,
  },
  {
    title: "ブロックの中の、割り切れない式",
    text: "> @[10/4]\n\n|@[-10/4]|",
    marked:
      '<blockquote><p><span class="framed">10/4＝2</span></p></blockquote>' +
      '<div class="table" style="margin-top: 1lh;"><table><tbody>' +
      '<tr><td><span class="framed">-10/4＝-2</span></td></tr></tbody></table></div>',
  },
  {
    title: "書いたとおりの改行と空の行",
    text: "一\n二\n\n三\n\n\n- 四\n\n- 五",
    marked:
      '<p>一<br>二</p><p style="margin-top: 1lh;">三</p>' +
      '<ul style="margin-top: 2lh;"><li><p>四</p></li><li style="margin-top: 1lh;"><p>五</p></li></ul>',
  },
];

/** 表の中の書き方。marked は表の中身 */
const tableCases = [
  {
    title: "見出しのセルと書式",
    text: "|~名前|**太字**|\\|と《名》|",
    marked: "<tbody><tr><th>名前</th><td><strong>太字</strong></td><td>|と《名》</td></tr></tbody>",
  },
  {
    title: "右のセルとつなぐ",
    text: "|>|>|一|二|",
    marked: '<tbody><tr><td colspan="3">一</td><td>二</td></tr></tbody>',
  },
  {
    title: "上のセルとつなぐ",
    text: "|一|二|\n|~|三|\n|~|四|",
    marked:
      '<tbody><tr><td rowspan="3">一</td><td>二</td></tr><tr><td>三</td></tr><tr><td>四</td></tr></tbody>',
  },
  {
    title: "見出しの行",
    text: "|~一|二|h\n|三|四|",
    marked:
      "<thead><tr><th>一</th><td>二</td></tr></thead><tbody><tr><td>三</td><td>四</td></tr></tbody>",
  },
  {
    title: "Markdown の見出しの行と列の寄せ",
    text: "| 一 | 二 | 三 |\n|---|:-:|--:|\n| 四 | 五 | 六 |",
    marked:
      '<col><col><col><thead><tr><th>一</th><th style="text-align: center;">二</th>' +
      '<th style="text-align: right;">三</th></tr></thead><tbody><tr><td>四</td>' +
      '<td style="text-align: center;">五</td><td style="text-align: right;">六</td></tr></tbody>',
  },
  {
    title: "セルの指定",
    text: "|LEFT:一|RIGHT:NOWRAP:二|SMALL:三|",
    marked:
      '<tbody><tr><td style="text-align: left;">一</td>' +
      '<td style="text-align: right;white-space: nowrap;">二</td>' +
      '<td style="font-size: smaller;">三</td></tr></tbody>',
  },
  {
    title: "列の指定",
    text: "|>|CENTER:10em|999px|c\n|一|LEFT:二|三|",
    marked:
      '<col style="width: calc(10em + 1em + 1px);"><col style="width: calc(10em + 1em + 1px);">' +
      '<col style="width: calc(300px + 1em + 1px);"><tbody><tr>' +
      '<td style="text-align: center;">一</td><td style="text-align: center;text-align: left;">二</td>' +
      "<td>三</td></tr></tbody>",
  },
];

it.each(lineCases)("$title を読む", ({ text, marked }) => {
  expect(html(formattedLine(text))).toBe(marked);
  expect(html(formattedText(text, Math.floor).body)).toBe(`<p>${marked}</p>`);
});

it.each([...lineCases, { title: "前と後ろの空白", text: " 名 ", plain: "名" }])(
  "$title の記号を除く",
  ({ text, plain }) => {
    expect(plainText(text)).toBe(plain);
  },
);

it.each(lineCases)("$title の記号を除いても、ルビの読みは後ろのかっこに残す", ({ text, marked }) => {
  const kept = marked.replaceAll(/<rt>(.+?)<\/rt>/g, "($1)").replaceAll(/<.+?>/g, "");
  expect(undecoratedLine(text)).toBe(kept);
});

it.each(lineCases)("リンクだけを読む時は、リンクでない$title を書いた文字のままにする", ({ text }) => {
  const link = /\[(.+?)(?:\]\(https:.+?\)|#aB3xY9\])/g;
  expect(unlinkedLine(text)).toBe(text.replace(link, "$1"));
});

it.each(lineCases)("ルビだけを読む時は、ルビでない$title を書いた文字のままにする", ({ text }) => {
  const ruby = /\|([^|《》]+)《([^《》]+)》/g;
  expect(html(rubiedLine(text))).toBe(text.replace(ruby, "<ruby>$1<rt>$2</rt></ruby>"));
});

it.each(blockCases)("$title を読む", ({ text, marked }) => {
  expect(html(formattedText(text, Math.floor).body)).toBe(marked);
});

it.each(blockCases)("$title は、コメントアウトの行の文字を消しても同じに読む", ({ text, marked }) => {
  const shown = replaceComments(text, () => "");
  expect(shown).not.toContain("消える");
  expect(html(formattedText(shown, Math.floor).body)).toBe(marked);
});

it.each([
  { text: "", shows: false },
  { text: "\n \n", shows: false },
  { text: "//一\n//二", shows: false },
  { text: "一", shows: true },
  { text: "# 一", shows: true },
])("「$text」に画面に出すものがあるかは $shows", ({ text, shows }) => {
  expect(hasContent(formattedText(text, Math.floor))).toBe(shows);
});

it.each(tableCases)("表の$title を読む",({ text, marked }) => {
  expect(html(formattedText(text, Math.floor).body)).toBe(
    `<div class="table"><table>${marked}</table></div>`,
  );
});

it.each([
  { mark: "data-table", attr: 'class="data-table"' },
  { mark: "max-table", attr: 'style="width: 100%;"' },
])("表の初めの $mark の行で見た目を変える", ({ mark, attr }) => {
  expect(html(formattedText(`|${mark}|\n|一|`, Math.floor).body)).toBe(
    `<div class="table"><table ${attr}><tbody><tr><td>一</td></tr></tbody></table></div>`,
  );
});

it("1 行目のいちばん大きな見出しを分ける", () => {
  const { heading, body } = formattedText("# **経歴**\n文\n# 次", Math.floor);
  expect(html(heading!)).toBe("<strong>経歴</strong>");
  expect(html(body)).toBe("<p>文</p><h3>次</h3>");
});

it.each([
  { title: "後ろが数字の掛け算", text: "::-500*2 と 物D*3 と *2" },
  { title: "英数字とかっこの間の掛け算", text: "LV*2 と a*b と (1+2)*(3+4) と {甲}*{乙}+{丙}*{丁}" },
  { title: "1 つの「_」", text: "_文字_ と snake_case" },
  { title: "1 組の《》", text: "《戦闘熟練》を取得" },
  { title: "ID の形でない [ ]", text: "[友人#aB3xY] と [文字]" },
  { title: "http と https でない URL", text: "[文字](javascript:alert(1)) と [文字](ftp://a.jp/)" },
  { title: "HTML のタグと文字参照", text: "<b>文字</b> &amp; <https:x>" },
  { title: "行の途中の見出しと表と箇条書き", text: "名 # 名 |a|b| - 一 > 二 // 三" },
])("$title は書いた文字のまま", ({ text }) => {
  expect(plainText(text)).toBe(text);
  expect(html(formattedText(text, Math.floor).body)).toBe(`<p>${text.replaceAll("<", "&lt;")}</p>`);
});

it.each([
  { title: "5 段目の見出し", text: "##### 名" },
  { title: "ほかの印の箇条書き", text: "* 一\n+ 二\n1) 三" },
  { title: "文の下の線", text: "一\n===" },
  { title: "ほかの印の横罫線", text: "***\n___\n* * *" },
  { title: "名前で引くリンク", text: "[一]: https" },
  { title: "終わりの「|」がない表", text: "|一|二" },
  { title: "始まりのない折り畳みの終わり", text: "[---]" },
])("複数行の書式に似た$title は、書いた文字のまま改行して出す", ({ text }) => {
  expect(html(formattedText(text, Math.floor).body)).toBe(`<p>${text.replaceAll("\n", "<br>")}</p>`);
});

it.each([
  { title: "たくさんの折り畳み", text: "[>]一\n".repeat(20_000) },
  { title: "たくさんの引用", text: `${">".repeat(20_000)}一` },
  { title: "たくさんの太字", text: "**一** ".repeat(100_000) },
  { title: "たくさんの空白", text: `##${" ".repeat(1_000_000)}一 #${" ".repeat(1_000_000)}二` },
  { title: "たくさんの表の行", text: "|一|~|\n".repeat(20_000) },
  { title: "たくさんの、変換しない複数の行", text: "```\n".repeat(20_001) },
  { title: "閉じ忘れた後のたくさんの改行と空白", text: `\`\`\`\n${"\n ".repeat(500_000)}` },
])("$title があっても止まらずに読む", { timeout: 5000 }, ({ text }) => {
  expect(formattedText(text, Math.floor).body.length).toBeGreaterThan(0);
});
