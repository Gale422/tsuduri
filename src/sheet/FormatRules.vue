<script setup lang="ts">
/** 使える書式と、その書き方の一覧。multilineFields は複数行の書式を使える欄の名前 */
defineProps<{ multilineFields: readonly string[] }>();

const inlineRules = [
  { name: "太字", example: "**文字**" },
  { name: "斜体", example: "*文字*" },
  { name: "打消線", example: "~~文字~~" },
  { name: "下線", example: "__文字__" },
  { name: "ルビ", example: "|文字《もじ》" },
  { name: "傍点", example: "《《文字》》" },
  { name: "透明", example: "{{文字}}" },
  { name: "リンク", example: "[文字](URL)" },
  { name: "URL のままのリンク", example: "https://example.com/" },
  { name: "別シートへのリンク", example: "[文字#シートの ID]" },
  { name: "書式を変換しない文字", example: "`文字`" },
  { name: "書式にしない記号", example: "\\*文字\\*" },
];
const multilineRules = [
  { name: "大見出し", example: "# 見出し" },
  { name: "中見出し", example: "## 見出し" },
  { name: "小見出し", example: "### 見出し" },
  { name: "4 段目の見出し", example: "#### 見出し" },
  { name: "欄の見出しの差し替え（欄の 1 行目に書く）", example: "# 見出し" },
  { name: "箇条書き", example: "- 項目\n  - 子の項目" },
  { name: "番号付きの箇条書き", example: "1. 項目\n2. 項目" },
  { name: "引用", example: "> 文字" },
  { name: "左寄せ", example: "LEFT:" },
  { name: "中央寄せ", example: "CENTER:" },
  { name: "右寄せ", example: "RIGHT:" },
  { name: "横罫線（直線）", example: "---" },
  { name: "横罫線（点線）", example: "* * * *" },
  { name: "横罫線（破線）", example: "- - - -" },
  { name: "定義リスト", example: ":項目|説明\n:|上の説明の続き" },
  { name: "折り畳み", example: "[>]項目名\n内容\n[---]" },
  { name: "開いた折り畳み", example: "[v]項目名\n内容\n[---]" },
  { name: "折り畳みの見出しを大きくする", example: "[>]# 見出し" },
  { name: "枠に入れて出す文字と計算", example: "@[5-1]" },
  { name: "書式を変換しない複数の行", example: "```\n1行目\n2行目\n```" },
  { name: "セルや見出しの中の改行", example: "1行目\\\\\n2行目" },
  { name: "コメントアウト", example: "//この行は表示されません" },
];
const tableRules = [
  { name: "表組み", example: "|セル|セル|" },
  { name: "Markdown の表", example: "|見出し|中央寄せ|右寄せ|\n|---|:-:|--:|\n|セル|セル|セル|" },
  { name: "見出しのセル", example: "|~見出し|セル|" },
  { name: "右のセルとつなぐ", example: "|>|セル|" },
  { name: "上のセルとつなぐ", example: "|上のセル|セル|\n|~|セル|" },
  { name: "寄せ", example: "|LEFT:左|CENTER:中央|RIGHT:右|" },
  { name: "折り返さない", example: "|NOWRAP:セル|" },
  { name: "小さい文字", example: "|SMALL:セル|" },
  { name: "見出しの行", example: "|~見出し|~見出し|h" },
  { name: "列の幅と寄せ", example: "|10em|CENTER:20%|NOWRAP:|c" },
  { name: "幅いっぱいの表", example: "|max-table|\n|セル|セル|" },
  { name: "データ表", example: "|data-table|\n|セル|セル|" },
];
const tableExample = [
  "|~名称|~個数|~効果|",
  "|NOWRAP:|CENTER:||c",
  "|>|>|~消耗|",
  "|回復薬|2|見本の効果|",
].join("\n");
</script>

<template>
  <dl>
    <template v-for="{ name, example } in inlineRules" :key="name">
      <dt>{{ name }}</dt>
      <dd>
        <code>{{ example }}</code>
      </dd>
    </template>
  </dl>
  <p>※以下は一部の複数行の欄でのみ有効です。（有効な欄：{{ multilineFields.join("／") }}）</p>
  <dl>
    <template v-for="{ name, example } in multilineRules" :key="name">
      <dt>{{ name }}</dt>
      <dd>
        <code>{{ example }}</code>
      </dd>
    </template>
  </dl>
  <h3>表組み</h3>
  <dl>
    <template v-for="{ name, example } in tableRules" :key="name">
      <dt>{{ name }}</dt>
      <dd>
        <code>{{ example }}</code>
      </dd>
    </template>
    <dt>使用例</dt>
    <dd>
      <code>{{ tableExample }}</code>
    </dd>
  </dl>
</template>

<style scoped>
/* 書き方の例が折り返されにくいように、書式の名前の列を先に折り返す */
dl {
  display: grid;
  grid-template-columns: fit-content(40%) 1fr;
  gap: var(--gap) var(--space);
  align-items: baseline;
  margin: 0;
}

dd {
  margin: 0;
}

h3 {
  margin: var(--space) 0 var(--gap);
  font-size: 0.9rem;
}

code {
  display: block;
  width: fit-content;
  padding: 0.1em 0.4em;
  border-radius: var(--radius);
  background: var(--tint);
  font-family: var(--mono);
  white-space: pre-wrap;
}

p {
  margin: var(--space) 0;
  padding-top: var(--space);
  border-top: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 0.75rem;
}
</style>
