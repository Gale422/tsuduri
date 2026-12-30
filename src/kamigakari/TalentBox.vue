<script setup lang="ts">
import { computed, ref } from "vue";
import IconButton from "../components/IconButton.vue";
import LabeledField from "../components/LabeledField.vue";
import { useReorder } from "../components/reorder";
import SectionBox from "../components/SectionBox.vue";
import { box } from "./boxes";
import AcquisitionMark from "./AcquisitionMark.vue";
import type { OfficialLatentTrait } from "./official";
import type { SheetContent, TalentPlace } from "./sheet";
import TalentCandidates from "./TalentCandidates.vue";
import TalentRows from "./TalentRows.vue";
import TalentTable from "./TalentTable.vue";
import "./talents.css";
import { latentFramesOf, moveTalents, setAside, sourcesOf } from "./talents";

/**
 * タレントのセクション。枠は動かさず、中のタレントだけを並べ替える。
 * latentTraits は、いちばん上に出すだけで書き換えられない
 */
const { latentTraits } = defineProps<{ latentTraits: readonly OfficialLatentTrait[] }>();
const sheet = defineModel<SheetContent>("sheet", { required: true });
const effectsShown = ref(true);

/** タレントを置く場所。枠の後ろに候補を続ける */
const places = computed<TalentPlace[]>(() => [
  ...sheet.value.talentFrames,
  ...sheet.value.talentCandidates,
]);
/** index 番目の候補の、places の中の番号 */
const placeIndexOfCandidate = (index: number) => sheet.value.talentFrames.length + index;

/** 枠のタレントを候補の最後に出す所の、places の続きの番号 */
const endOfPlaces = computed(() => places.value.length);

const { row, handle, dragged } = useReorder((from, to) => {
  const source = places.value[from]!;
  if (to === endOfPlaces.value) setAside(sheet.value.talentCandidates, source);
  else moveTalents(sheet.value, source, places.value[to]!);
}, nextOfSameKind);

/** 枠のタレントをドラッグしているか */
const isFrameDragged = computed(
  () => dragged.value !== undefined && dragged.value < sheet.value.talentFrames.length,
);

/** index の場所と同じ種類の枠か、候補どうしの、いちばん近い場所の番号。なければ undefined */
function nextOfSameKind(index: number, step: 1 | -1) {
  const kinds = places.value.map((_, number) => sheet.value.talentFrames[number]?.kind);
  for (let next = index + step; next in kinds; next += step) {
    if (kinds[next] === kinds[index]) return next;
  }
  return undefined;
}
</script>

<template>
  <SectionBox v-bind="box('talents')">
    <template #tools>
      <button type="button" class="plain" @click="effectsShown = !effectsShown">
        {{ effectsShown ? "効果を非表示" : "効果を表示" }}
      </button>
    </template>

    <TalentTable :effects-shown>
      <div
        v-for="(frame, frameIndex) in latentFramesOf(latentTraits)"
        :key="frameIndex"
        :class="['grid-row', 'talent-place', frame.kind]"
      >
        <div
          v-for="(talent, index) in frame.talents"
          :key="index"
          class="grid-row talent unchangeable"
        >
          <AcquisitionMark :frame :index class="mark" />
          <LabeledField label="名称" class="wide">
            <b>{{ talent.name }}</b>
          </LabeledField>
          <LabeledField label="タイミング">{{ talent.timing }}</LabeledField>
          <LabeledField label="距離">{{ talent.range }}</LabeledField>
          <LabeledField label="対象">{{ talent.target }}</LabeledField>
          <LabeledField label="コスト" class="wide">{{ talent.cost }}</LabeledField>
          <LabeledField label="制限">{{ talent.limit }}</LabeledField>
          <LabeledField v-show="effectsShown" label="効果" class="effect">
            {{ talent.effect }}
          </LabeledField>
          <LabeledField v-show="effectsShown" label="参照" class="reference">
            {{ talent.reference }}
          </LabeledField>
        </div>
      </div>

      <div
        v-for="(frame, index) in sheet.talentFrames"
        :key="index"
        v-bind="row(index)"
        :class="['grid-row', 'talent-place', frame.kind]"
      >
        <TalentRows
          v-model="frame.talents"
          :frame
          :sources="sourcesOf(sheet, frame)"
          :effects-shown
        >
          <template #start>
            <IconButton icon="handle" label="ドラッグで並べ替え" v-bind="handle(index)" />
          </template>
        </TalentRows>
      </div>
    </TalentTable>
    <p class="note">『増』にチェックを入れると下に欄が一つ追加されます</p>

    <TalentCandidates
      v-model="sheet.talentCandidates"
      v-bind="isFrameDragged ? row(endOfPlaces) : {}"
      :sources="sourcesOf(sheet, undefined)"
      :effects-shown
      :receiving="isFrameDragged"
      :row="(index) => row(placeIndexOfCandidate(index))"
      :handle="(index) => handle(placeIndexOfCandidate(index))"
    />
  </SectionBox>
</template>

<style scoped>
/* 空の値があっても、折り返した行の項目名を上でそろえる */
.unchangeable {
  align-items: start;

  & > .mark {
    align-self: center;
  }
}

/* 書き換えられない文字を、入力欄の中の文字とそろえる */
.unchangeable > .labeled {
  padding: 0.15rem 0.5em;
}

/* 名称を、ドラッグハンドルと「増」と印のない行でも同じ列に置く */
.unchangeable > .mark + .labeled {
  grid-column: 5;
}

/* 中身が入る場所 */
.talent-place:is(.drops-before, .drops-after) {
  outline: 3px solid var(--main-text);
  box-shadow: none;
}
</style>
