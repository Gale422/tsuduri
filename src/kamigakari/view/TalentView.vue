<script setup lang="ts">
import { ref } from "vue";
import { sum } from "../../common/records";
import LabeledField from "../../components/LabeledField.vue";
import SectionFrame from "../../components/SectionFrame.vue";
import SheetValue from "../../sheet/SheetValue.vue";
import { box } from "../boxes";
import AcquisitionMark from "../AcquisitionMark.vue";
import type { OfficialLatentTrait } from "../official";
import type { TalentFrame } from "../sheet";
import "../talents.css";
import { costLinesOf, latentFramesOf } from "../talents";

/**
 * タレントのセクション。いちばん上に latentTraits を出す。
 * 効果を畳んでいる間は、選んだタレントの効果だけを出す
 */
const { latentTraits, frames } = defineProps<{
  latentTraits: readonly OfficialLatentTrait[];
  frames: readonly TalentFrame[];
}>();

/** 初めから全部の効果を開いておく、frames のタレントの数の上限 */
const openLimit = 10;
const isFolded = ref(sum(frames.map(({ talents }) => talents.length)) > openLimit);

const headings = [
  "取得",
  "名称",
  "タイミング",
  "距離",
  "対象",
  "コスト",
  "制限",
  "取得元",
  "参照",
];
</script>

<template>
  <SectionFrame v-bind="box('talents')">
    <template #tools>
      <button type="button" class="plain" @click="isFolded = !isFolded">
        {{ isFolded ? "効果を全展開" : "効果を折畳む" }}
      </button>
    </template>

    <div class="grid-table stacks compact">
      <div
        v-for="(frame, frameIndex) in [...latentFramesOf(latentTraits), ...frames]"
        :key="frameIndex"
        :class="['grid-row', 'talent-place', frame.kind]"
      >
        <div
          v-for="(talent, index) in frame.talents"
          :key="index"
          :class="['grid-row', 'talent', { folded: isFolded }]"
          :tabindex="isFolded ? 0 : undefined"
        >
          <AcquisitionMark :frame :index class="mark" />
          <LabeledField label="名称" class="wide">
            <b>
              {{ talent.mark === "無印" ? "" : talent.mark }}
              <SheetValue :text="talent.name" :length="[6, 14]" />
            </b>
          </LabeledField>
          <LabeledField label="タイミング"><SheetValue :text="talent.timing" /></LabeledField>
          <LabeledField label="距離"><SheetValue :text="talent.range" /></LabeledField>
          <LabeledField label="対象"><SheetValue :text="talent.target" /></LabeledField>
          <LabeledField label="コスト" class="cost">
            <SheetValue v-for="(line, i) in costLinesOf(talent)" :key="i" :text="line" />
          </LabeledField>
          <LabeledField label="制限"><SheetValue :text="talent.limit" /></LabeledField>
          <LabeledField label="取得元"><SheetValue :text="talent.source" /></LabeledField>
          <LabeledField label="参照"><SheetValue :text="talent.reference" /></LabeledField>
          <div class="effect"><SheetValue :text="talent.effect" :length="[10, 20]" /></div>
        </div>
      </div>

      <div class="grid-row headings" aria-hidden="true">
        <span v-for="name in headings" :key="name" class="caption">{{ name }}</span>
      </div>
    </div>
  </SectionFrame>
</template>

<style scoped>
.grid-table {
  --columns:
    auto minmax(6.8em, 3fr) minmax(4.6em, 1.2fr) minmax(4.2em, 1.2fr) minmax(2.8em, 1fr)
    fit-content(9em) minmax(6.3em, 1.6fr) minmax(3.4em, 1.3fr) minmax(5.4em, 1.3fr);

  column-gap: 0.25rem;
}

.talent-place {
  padding-block: 0.15rem;
}

.talent {
  align-items: start;
}

.wide {
  --basis: 14em;
}

.headings > :first-child {
  grid-column: 1;
}

.mark {
  grid-row: 1 / span 2;
  align-items: baseline;
  min-width: 5em;
}

/* 区切りの空白で折り返す */
.cost {
  word-break: keep-all;
  overflow-wrap: anywhere;
}

.effect {
  flex: 1 1 100%;
  grid-column: 2 / -1;
}

.folded {
  cursor: pointer;

  &:not(:focus-within) .effect {
    display: none;
  }
}
</style>
