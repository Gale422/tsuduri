<script setup lang="ts">
import LabeledField from "../components/LabeledField.vue";
import { confirmRemoval } from "../components/removal";
import SuggestedText from "../components/SuggestedText.vue";
import WrappingText from "../components/WrappingText.vue";
import AcquisitionMark from "./AcquisitionMark.vue";
import { emptyTalent } from "./sheet";
import type { Talent, TalentFrame } from "./sheet";
import TalentCosts from "./TalentCosts.vue";
import "./talents.css";
import { changeTiming, hasFilledTalent, isMisplaced } from "./talents";
import {
  limitSuggestions,
  referenceExample,
  talentMarks,
  talentRanges,
  talentTargets,
  talentTimings,
} from "./terms";

/**
 * 同じ場所のタレントを 1 行に 1 つずつ並べた、TalentTable の中の行。
 * frame はタレントを置いた枠で、枠に置かないタレントには渡さない。sources は取得元の候補。
 * effectsShown が偽の間は取得元と効果と参照を隠し、誤りの取得元だけは出す。
 * start は最初の行の左端に、end は最初の行の右端に置く
 */
defineProps<{
  frame?: TalentFrame;
  sources: readonly string[];
  effectsShown: boolean;
}>();
const talents = defineModel<Talent[]>({ required: true });
defineSlots<{ start(): unknown; end?(): unknown }>();

/** index のタレントで取得したタレントの行が、すぐ下にあるか */
const hasExtra = (index: number) => index < talents.value.length - 1;

/** index のタレントで取得するタレントの行を、すぐ下に追加する */
function addExtra(index: number) {
  talents.value.splice(index + 1, 0, emptyTalent());
}

/** index のタレントより下の行をすべて削除する。値があれば確認する */
function removeExtras(index: number) {
  if (hasFilledTalent(talents.value.slice(index + 1)) && !confirmRemoval()) return;
  talents.value.length = index + 1;
}

function toggleExtra(event: Event, index: number) {
  const check = event.target as HTMLInputElement;
  if (check.checked) addExtra(index);
  else removeExtras(index);
  check.checked = hasExtra(index);
}
</script>

<template>
  <div v-for="(talent, index) in talents" :key="index" class="grid-row talent">
    <slot v-if="index === 0" name="start"></slot>
    <AcquisitionMark :frame :index class="mark" />
    <LabeledField label="増" class="narrow">
      <input
        type="checkbox"
        aria-label="増"
        :checked="hasExtra(index)"
        @change="toggleExtra($event, index)"
      />
    </LabeledField>
    <LabeledField label="印" class="narrow">
      <select v-model="talent.mark" aria-label="印">
        <option v-for="mark in talentMarks" :key="mark">{{ mark }}</option>
      </select>
    </LabeledField>
    <LabeledField label="名称" class="wide">
      <input v-model="talent.name" type="text" class="name" aria-label="名称" />
    </LabeledField>
    <LabeledField label="タイミング">
      <SuggestedText
        :model-value="talent.timing"
        label="タイミング"
        :suggestions="talentTimings"
        @update:model-value="changeTiming(talent, $event)"
      />
    </LabeledField>
    <LabeledField label="距離">
      <SuggestedText v-model="talent.range" label="距離" :suggestions="talentRanges" />
    </LabeledField>
    <LabeledField label="対象">
      <SuggestedText v-model="talent.target" label="対象" :suggestions="talentTargets" />
    </LabeledField>
    <LabeledField label="コスト" class="wide">
      <TalentCosts v-model="talents[index]!" />
    </LabeledField>
    <LabeledField label="制限">
      <SuggestedText v-model="talent.limit" label="制限" :suggestions="limitSuggestions" />
    </LabeledField>
    <LabeledField v-show="effectsShown || isMisplaced(frame, talent)" label="取得元" class="source">
      <SuggestedText
        v-model="talent.source"
        label="取得元"
        :suggestions="sources"
        :invalid="isMisplaced(frame, talent)"
      />
    </LabeledField>
    <LabeledField v-show="effectsShown" label="効果" class="effect">
      <WrappingText v-model="talent.effect" label="効果" />
    </LabeledField>
    <LabeledField v-show="effectsShown" label="参照" class="reference">
      <input
        v-model="talent.reference"
        type="text"
        aria-label="参照"
        :placeholder="referenceExample"
      />
    </LabeledField>
    <div v-if="index === 0 && $slots.end" class="end"><slot name="end"></slot></div>
  </div>
</template>

<style scoped>
.narrow {
  flex: none;
}

input[type="checkbox"] {
  width: 1.1rem;
  height: var(--control);
  margin: 0 auto;
  accent-color: var(--main);
  cursor: pointer;
}

.name {
  font-weight: bold;
}

.end {
  grid-area: 1 / -2;
}
</style>
