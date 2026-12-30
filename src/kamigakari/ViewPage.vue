<script setup lang="ts">
import { ref } from "vue";
import LabeledField from "../components/LabeledField.vue";
import SectionFrame from "../components/SectionFrame.vue";
import ZoomableImage from "../components/ZoomableImage.vue";
import type { ViewOpening } from "../sheet/api";
import { formattedText, hasContent } from "../sheet/formatting";
import SheetValue from "../sheet/SheetValue.vue";
import SheetViewer from "../sheet/SheetViewer.vue";
import TextSection from "../sheet/TextSection.vue";
import { formattedTransactions } from "../sheet/transaction-formatting";
import ValueTable from "../sheet/ValueTable.vue";
import { isRestricted } from "../sheet/visibility";
import { box } from "./boxes";
import { kamigakari } from "./game";
import type { OfficialLatentTrait } from "./official";
import { sheetOutput } from "./output";
import { openFieldNames } from "./sheet";
import type { SheetContent } from "./sheet";
import { totalsOf } from "./totals";
import AbilityView from "./view/AbilityView.vue";
import EquipmentView from "./view/EquipmentView.vue";
import SessionView from "./view/SessionView.vue";
import { filledSheet, maskedSheet } from "./view/shown-sheet";
import {
  belongingTablesOf,
  connectionTableOf,
  emotionTableOf,
  goldOf,
  lifePathTableOf,
  profileOf,
  progressOf,
  titleTableOf,
} from "./view/tables";
import TalentView from "./view/TalentView.vue";

/** 神我狩のシートの閲覧画面。id はサイトにあるシートの ID で、なければ、サイトにつながる操作を出さない */
const { opening } = defineProps<{
  officialLatentTraits: readonly OfficialLatentTrait[];
  id?: string;
  opening: ViewOpening<SheetContent>;
}>();

const { content, secrecy, isAuthor } = opening;
const isMasked = isRestricted(secrecy, isAuthor);
const sheet = isMasked ? maskedSheet(content) : filledSheet(content);
const totals = totalsOf(sheet);

const belongings = belongingTablesOf(sheet);

const transactions = formattedTransactions(sheet.transactions);
const showsAllTransactions = ref(false);
const freeHistory = formattedText(sheet.freeHistory);
</script>

<template>
  <SheetViewer
    v-bind="kamigakari"
    :id
    :opening
    :output="sheetOutput"
    :open-fields="openFieldNames"
  >
    <div class="columns">
      <div class="boxes">
        <div class="overview">
          <ZoomableImage :url="opening.image" alt="キャラクター画像" class="image" />
          <div class="boxes">
            <SectionFrame id="profile" title="種族・プロフィール">
              <div class="wrap progress">
                <LabeledField v-for="(value, label) in progressOf(totals)" :key="label" :label>
                  <b><SheetValue :length="[1, 3]">{{ value.toLocaleString() }}</SheetValue></b>
                </LabeledField>
              </div>
              <div class="wrap profile">
                <LabeledField v-for="{ label, text } in profileOf(sheet)" :key="label" :label>
                  <SheetValue :text :field="label" />
                </LabeledField>
              </div>
            </SectionFrame>
            <SectionFrame v-bind="box('titles')">
              <ValueTable v-bind="titleTableOf(sheet)" />
            </SectionFrame>
          </div>
        </div>
        <AbilityView :sheet :totals />
        <EquipmentView :sheet :totals />
        <SectionFrame v-bind="box('life-path')">
          <ValueTable v-bind="lifePathTableOf(sheet)" />
        </SectionFrame>
      </div>
      <div class="boxes right">
        <TalentView :latent-traits="officialLatentTraits" :frames="sheet.talentFrames" />
        <SectionFrame v-bind="box('gold')">
          <b class="gold"><SheetValue :text="goldOf(sheet, totals)" :length="[3, 6]" /> G</b>
        </SectionFrame>
        <SectionFrame v-bind="box('belongings')">
          <span v-if="belongings.length === 0">なし</span>
          <template v-for="({ kind, table }, index) in belongings" :key="index">
            <h3><SheetValue :text="kind" /></h3>
            <ValueTable v-bind="table" class="belongings" />
          </template>
        </SectionFrame>
        <TextSection
          v-if="hasContent(transactions)"
          v-bind="box('transactions')"
          :class="{ limited: !showsAllTransactions }"
          field="transactions"
          :text="transactions"
        >
          <template #tools>
            <button
              type="button"
              class="plain"
              @click="showsAllTransactions = !showsAllTransactions"
            >
              {{ showsAllTransactions ? "収支履歴を畳む" : "収支履歴を展開" }}
            </button>
          </template>
        </TextSection>
        <SessionView :sheet :totals />
      </div>
      <div class="boxes">
        <SectionFrame v-bind="box('emotions')">
          <ValueTable v-bind="emotionTableOf(sheet, isMasked)" />
        </SectionFrame>
        <SectionFrame v-bind="box('connections')">
          <ValueTable v-bind="connectionTableOf(sheet)" />
        </SectionFrame>
        <TextSection v-bind="box('memo')" field="memo" :text="formattedText(sheet.memo)" />
        <TextSection
          v-if="hasContent(freeHistory)"
          v-bind="box('free-history')"
          field="freeHistory"
          :text="freeHistory"
        />
      </div>
    </div>
  </SheetViewer>
</template>

<style scoped>
.columns {
  display: grid;
  gap: var(--space);
  align-items: start;
}

/* 幅 43rem の列が 2 つ入る時は、.right を右の列にして、その前と後のまとまりを左の列に積む */
@container (width >= 86.75rem) {
  .columns {
    grid-template-rows: auto 1fr;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .right {
    grid-area: 1 / 2 / 3;
  }
}

.overview {
  display: grid;
  gap: var(--space);
}

.image {
  width: min(100%, 16rem);
  margin: 0 auto;
}

/* 項目を読める幅を残して画像を右に置けない時は、画像を上に置く */
@container (width >= 36rem) {
  .overview {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  /* 最後のセクションを、画像の下の端まで伸ばす */
  .overview .boxes > :last-child {
    flex: 1;
  }

  .image {
    grid-area: 1 / 2;
    width: 16rem;
  }
}

.wrap {
  align-items: start;
}

/* 値の長さなりに詰めて並べる */
.profile {
  --basis: auto;
  --grow: 0;

  column-gap: 1.6em;
}

.progress {
  margin-bottom: var(--gap);
}

/* 種別ごとの表で、列の位置をそろえる */
.belongings :deep(td:first-child) {
  width: 32%;
}

.belongings :deep(td:not(:first-child, :last-child)) {
  width: 5em;
}

/* 決めた高さを超える中身は、セクションの中でスクロールする */
.limited :deep(.content) {
  max-height: 16em;
  overflow-y: auto;
}

:is(.progress, .gold) {
  font-size: 1.1rem;
}
</style>
