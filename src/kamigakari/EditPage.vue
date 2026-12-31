<script setup lang="ts">
import { computed, ref, watchEffect } from "vue";
import ActionForm from "../components/ActionForm.vue";
import type { ContentSource } from "../sheet/content-source";
import ImageBox from "../sheet/ImageBox.vue";
import NameBox from "../sheet/NameBox.vue";
import SheetEditor from "../sheet/SheetEditor.vue";
import TextBox from "../sheet/TextBox.vue";
import type { Visibility } from "../sheet/visibility";
import AbilityBox from "./AbilityBox.vue";
import BelongingsBoxes from "./BelongingsBoxes.vue";
import { box, boxTitles, multilineFields } from "./boxes";
import ConnectionBox from "./ConnectionBox.vue";
import EmotionBox from "./EmotionBox.vue";
import EquipmentBox from "./EquipmentBox.vue";
import { kamigakari } from "./game";
import GrowthBox from "./GrowthBox.vue";
import LifePathBox from "./LifePathBox.vue";
import type {
  OfficialExplorerSet,
  OfficialLatentTrait,
  OfficialRace,
  OfficialTitle,
} from "./official";
import { sheetOutput } from "./output";
import ProfileBox from "./ProfileBox.vue";
import RaceBox from "./RaceBox.vue";
import RegulationBox from "./RegulationBox.vue";
import SessionBox from "./SessionBox.vue";
import { readSheet } from "./sheet";
import TalentBox from "./TalentBox.vue";
import TitleBox from "./TitleBox.vue";
import { totalsOf } from "./totals";
import TotalsBar from "./TotalsBar.vue";

/**
 * 神我狩のシートの入力画面。id はシートの ID。
 * content は編集を始める中身で、前のデータ形式のものでもよい。なければ新しいシートを作る。
 * image は画像の URL で、画像がなければ空の文字列。saved は、一度でも保存したシートか。
 * source は、最新の版でない中身から編集を始める時の、その出どころ
 */
const { officialRaces, officialTitles, content, image, saved } = defineProps<{
  officialRaces: readonly OfficialRace[];
  officialTitles: readonly OfficialTitle[];
  officialExplorerSets: readonly OfficialExplorerSet[];
  officialLatentTraits: readonly OfficialLatentTrait[];
  playerName: string;
  id: string;
  content?: object;
  visibility: Visibility;
  image: string;
  saved: boolean;
  source?: ContentSource;
}>();

const sheet = ref(readSheet(content));
const editedImage = ref(image);
const totals = computed(() => totalsOf(sheet.value));

const officialAbilities = computed(() => {
  const { name, abilityType } = sheet.value.race;
  const official = officialRaces.find((race) => race.name === name);
  return abilityType === "" ? undefined : official?.abilities[abilityType];
});

watchEffect(() => Object.assign(sheet.value.race.abilities, officialAbilities.value));

/** 作成レギュレーションを開いているか。初めは、新しいシートの時だけ開いておく */
const regulationOpen = ref(!saved);
</script>

<template>
  <SheetEditor
    v-model:sheet="sheet"
    v-model:image="editedImage"
    :game="kamigakari.game"
    :game-name="kamigakari.gameName"
    :output="sheetOutput"
    :player-name
    :id
    :visibility
    :saved
    :source
    :titles="boxTitles"
    :multiline-fields
  >
    <template #default="{ applyLatest }">
      <RegulationBox
        v-model:sheet="sheet"
        v-model:open="regulationOpen"
        :explorer-sets="officialExplorerSets"
      />
      <NameBox v-model="sheet" v-bind="box('name')" :player-name />
      <ImageBox v-model="editedImage" v-bind="box('image')" />
      <div class="box-group">
        <RaceBox
          v-model:race="sheet.race"
          v-model:profile="sheet.profile"
          :race-names="officialRaces.map(({ name }) => name)"
        />
        <TitleBox
          v-model:main="sheet.mainTitle"
          v-model:sub="sheet.subTitle"
          v-model:acquired="sheet.acquiredTitles"
          :official-titles
        />
        <AbilityBox
          v-model:sheet="sheet"
          :totals
          :race-locked="officialAbilities !== undefined"
        />
        <GrowthBox v-model:sheet="sheet" :totals />
        <TalentBox v-model:sheet="sheet" :latent-traits="officialLatentTraits" />
      </div>
      <div class="box-group">
        <EquipmentBox v-model:sheet="sheet" :totals />
        <BelongingsBoxes v-model:sheet="sheet" :totals />
      </div>
      <div class="box-group">
        <ProfileBox v-model="sheet.profile" />
        <div class="wrap sections">
          <LifePathBox v-model="sheet.lifePath" class="life-path" />
          <EmotionBox v-model="sheet.emotions" class="emotions" />
        </div>
        <ConnectionBox v-model="sheet.connections" />
        <TextBox v-model="sheet.memo" v-bind="box('memo')">
          <ActionForm
            v-if="applyLatest"
            class="apply"
            button="最新のメモを適用する"
            :action="() => applyLatest('memo')"
          />
        </TextBox>
        <TextBox v-model="sheet.freeHistory" v-bind="box('free-history')">
          <ActionForm
            v-if="applyLatest"
            class="apply"
            button="最新の履歴（自由記入）を適用する"
            :action="() => applyLatest('freeHistory')"
          />
        </TextBox>
      </div>
      <SessionBox v-model:sheet="sheet" :totals>
        <ActionForm
          v-if="applyLatest"
          class="apply"
          button="最新のセッション履歴を適用する"
          :action="() => applyLatest('sessions')"
        />
      </SessionBox>
    </template>

    <template #footer><TotalsBar :sheet :totals /></template>
  </SheetEditor>
</template>

<style scoped>
/* 感情のプレースホルダーが欄に入りきる幅を残せない時は、縦に並べる */
.life-path {
  --basis: 32em;
  --grow: 1.6;
}

.emotions {
  --basis: 20em;
}

.apply {
  margin-top: var(--space);
}
</style>
