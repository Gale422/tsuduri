<script setup lang="ts">
import type { MarkupNode } from "../../common/markdown";
import { numberOf } from "../../common/number-field-value";
import { withThousands } from "../../common/text";
import LabeledField from "../../components/LabeledField.vue";
import MarkupView from "../../components/MarkupView";
import SectionFrame from "../../components/SectionFrame.vue";
import { formattedLine } from "../../sheet/formatting";
import { useSessionFold } from "../../sheet/session-fold";
import SheetValue from "../../sheet/SheetValue.vue";
import { box } from "../boxes";
import { creationOf } from "../sheet";
import type { SheetContent } from "../sheet";
import type { Totals } from "../totals";

/** セッション履歴のセクション。長い履歴は、初めは最後のほうだけを出す */
const { sheet, totals } = defineProps<{ sheet: SheetContent; totals: Totals }>();

/** 区切りで分けた参加者ごとの、書式を読んだ名前。リンクなどの要素の中では分けない */
function membersOf(text: string): MarkupNode[][] {
  const members: MarkupNode[][] = [[]];
  for (const node of formattedLine(text)) {
    const [first, ...rest] = typeof node === "string" ? node.split(/[,、\s]+/) : [node];
    members.at(-1)!.push(first!);
    members.push(...rest.map((name) => [name]));
  }
  return members.filter((nodes) => nodes.some((node) => node !== ""));
}

let count = 0;
/** 番号は、GM の入力があるセッションにだけ順に振る */
const sessions = sheet.sessions.map((session) => ({
  ...session,
  number: session.gm === "" ? "" : ++count,
  members: membersOf(session.members),
}));

const { isLong, isFolded, shown } = useSessionFold(sessions);

const headings = {
  "No.": "",
  日付: "",
  タイトル: "",
  経験値: "number",
  G: "number",
  GM: "",
  参加者: "",
};
</script>

<template>
  <SectionFrame v-bind="box('sessions')">
    <template #tools>
      <button v-if="isLong" type="button" class="plain" @click="isFolded = !isFolded">
        {{ isFolded ? "履歴を展開" : "履歴を畳む" }}
      </button>
    </template>

    <div class="grid-table stacks compact">
      <div class="grid-row session">
        <span class="name">
          キャラクター作成<template v-if="sheet.regulation.method === 'level'"
            >（LV<SheetValue>{{ sheet.regulation.level }}</SheetValue
            >）</template
          >
        </span>
        <LabeledField label="経験値" class="number">
          <SheetValue :length="[1, 3]">
            {{ creationOf(sheet.regulation).exp.toLocaleString() }}
          </SheetValue>
        </LabeledField>
        <LabeledField label="G" class="number">
          <SheetValue :length="[3, 6]">
            {{ numberOf(sheet.regulation.gold).toLocaleString() }}
          </SheetValue>
        </LabeledField>
        <div v-if="sheet.explorerSet" class="memo">探索者セット：{{ sheet.explorerSet }}</div>
        <div v-if="sheet.regulation.memo" class="memo">
          <SheetValue :text="sheet.regulation.memo" />
        </div>
      </div>

      <div v-if="isFolded" class="full omitted">︙省略されたセッション履歴︙</div>

      <div v-for="(session, index) in shown" :key="index" class="grid-row session">
        <LabeledField label="No." class="narrow">{{ session.number }}</LabeledField>
        <LabeledField label="日付"><SheetValue :text="session.date" /></LabeledField>
        <LabeledField label="タイトル" class="wide">
          <SheetValue :text="session.title" />
        </LabeledField>
        <LabeledField label="経験値" class="number">
          <SheetValue :text="withThousands(session.exp)" />
        </LabeledField>
        <LabeledField label="G" class="number">
          <SheetValue :text="withThousands(session.gold)" />
        </LabeledField>
        <LabeledField label="GM"><SheetValue :text="session.gm" /></LabeledField>
        <LabeledField label="参加者" class="wide">
          <div class="members">
            <SheetValue v-for="(nodes, i) in session.members" :key="i">
              <MarkupView :nodes />
            </SheetValue>
          </div>
        </LabeledField>
        <div v-if="session.memo" class="memo"><SheetValue :text="session.memo" /></div>
      </div>

      <div class="grid-row session sum">
        <span class="name">取得総計</span>
        <LabeledField label="経験値" class="number">
          <SheetValue :length="[1, 3]">{{ totals.exp.gained.toLocaleString() }}</SheetValue>
        </LabeledField>
        <LabeledField label="G" class="number">
          <SheetValue :length="[3, 6]">{{ totals.gold.sessions.toLocaleString() }}</SheetValue>
        </LabeledField>
      </div>

      <div class="grid-row headings" aria-hidden="true">
        <span v-for="(kind, name) in headings" :key="name" :class="['caption', kind]">{{ name }}</span>
      </div>
    </div>
  </SectionFrame>
</template>

<style scoped>
.grid-table {
  --columns:
    minmax(2em, auto) minmax(6em, max-content) minmax(9em, 3fr) repeat(2, minmax(4em, max-content))
    minmax(6em, 1.3fr) minmax(8em, 2.4fr);

  row-gap: 0;
}

.session {
  align-items: start;
  padding: var(--gap) 0;
  border-bottom: 1px solid var(--line);
}

.headings > :first-child {
  grid-column: 1;
}

/* 日付とタイトルの列に置く、行の名前 */
.name {
  flex: 1 1 9em;
  grid-column: 2 / 4;
  font-weight: bold;
}

.narrow {
  --basis: 2em;

  flex-grow: 0;
}

.wide {
  --basis: 12em;
}

.number {
  --basis: 5em;
}

.memo {
  flex: 1 1 100%;
  grid-column: 2 / -1;
  color: var(--ink-soft);
}

.members {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.8em;
}

.omitted {
  padding: var(--gap);
  color: var(--ink-soft);
  text-align: center;
}

.sum {
  font-weight: bold;
}
</style>
