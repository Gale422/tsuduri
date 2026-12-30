<script setup lang="ts">
import { nextTick, ref, useTemplateRef, watch } from "vue";
import { useDocked } from "../components/docked";
import EditableRows from "../components/EditableRows.vue";
import IconButton from "../components/IconButton.vue";
import type { useReorder } from "../components/reorder";
import { emptyPlace } from "./sheet";
import type { TalentPlace } from "./sheet";
import TalentRows from "./TalentRows.vue";
import TalentTable from "./TalentTable.vue";

/**
 * 親の要素が見えている間は画面の下の端に残る、タレントの候補の表。閉じている間は名称だけを 1 行に並べる。
 * sources は取得元の候補。effectsShown が偽の間は、取得元と効果と参照を隠す。
 * row と handle は、index 番目の候補の要素とドラッグハンドルにバインドするものを返す。
 * receiving の間は、候補の最後に置けることを知らせる
 */
defineProps<{
  sources: readonly string[];
  effectsShown: boolean;
  row: ReturnType<typeof useReorder>["row"];
  handle: ReturnType<typeof useReorder>["handle"];
  receiving: boolean;
}>();
const candidates = defineModel<TalentPlace[]>({ required: true });
const open = ref(false);

const handleButton = { icon: "handle", label: "ドラッグで並べ替え" } as const;

useDocked(useTemplateRef("root"));

const list = useTemplateRef("list");
/** 画面に出ている最後の候補の要素 */
const lastCandidate = () =>
  [...list.value!.querySelectorAll<HTMLElement>(".候補, .candidate-name")].at(-1)!;

/** 空の候補を最後に足して、表を開いて名称の欄を選ぶ */
async function add() {
  candidates.value.push(emptyPlace());
  open.value = true;
  await nextTick();
  lastCandidate().querySelector<HTMLElement>(".name")!.focus({ preventScroll: true });
}

/** 候補が増えたら、最後の候補の頭が見える所までスクロールする */
watch(
  () => candidates.value.length,
  (count, before) => {
    if (count <= before) return;
    const last = lastCandidate();
    const covered = parseFloat(getComputedStyle(list.value!).scrollPaddingTop);
    list.value!.scrollTop = last.offsetTop - covered;
    list.value!.scrollLeft = last.offsetLeft;
  },
  { flush: "post" },
);
</script>

<template>
  <div ref="root" class="candidates" :class="{ open, receiving }">
    <h3>
      <button type="button" :aria-expanded="open" @click="open = !open">タレントの候補</button>
    </h3>
    <div ref="list" class="list">
      <TalentTable v-if="open" :effects-shown>
        <EditableRows v-model="candidates" name="候補" :blank="emptyPlace">
          <template #default="{ item, index, remove }">
            <div v-bind="row(index)" class="grid-row talent-place 候補">
              <TalentRows v-model="item.talents" :sources :effects-shown>
                <template #start><IconButton v-bind="{ ...handleButton, ...handle(index) }" /></template>
                <template #end><IconButton v-bind="remove" /></template>
              </TalentRows>
            </div>
          </template>
        </EditableRows>
      </TalentTable>
      <div v-else class="names">
        <div v-for="({ talents }, index) in candidates" :key="index" v-bind="row(index)" class="candidate-name">
          <IconButton v-bind="{ ...handleButton, ...handle(index) }" :title="talents[0]!.name" />
          <span>{{ talents[0]!.name || "（名称なし）" }}</span>
        </div>
      </div>
    </div>
    <button v-if="!open" type="button" class="add" aria-label="候補を追加" @click="add">
      ＋ 候補を追加
    </button>
    <span v-show="receiving" class="hint">ここに置くと、候補の最後に移ります</span>
  </div>
</template>

<style scoped>
/* 左右はセクションの端まで広げて、中の表の列をセクションの中の表とそろえる */
.candidates {
  --edge: 2px;

  display: grid;
  position: sticky;
  bottom: 0;
  grid-template-areas: "title add" "list list";
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0 var(--space);
  align-items: center;
  margin: var(--space) calc(var(--space) * -1) 0;
  padding: var(--gap) calc(var(--space) - var(--edge));
  border: var(--edge) solid var(--main-text);
  border-radius: var(--radius);
  background: var(--sheet);

  /* 閉じている間は、幅が足りれば題と名称と追加のボタンを 1 行に並べる */
  @container (width >= 36em) {
    &:not(.open) {
      grid-template-areas: "title list add";
      grid-template-columns: auto minmax(0, 1fr) auto;
    }
  }

  &.receiving {
    border-style: dashed;
  }

  /* 中身が入る場所 */
  &.drops-after {
    box-shadow: none;
    outline: 3px solid var(--main-text);
  }
}

h3 {
  grid-area: title;
  margin: 0;
  font-size: 0.95rem;
}

h3 > button {
  height: var(--control);
  padding: 0;
  border: 0;
  background: none;
  color: var(--main-text);
  cursor: pointer;

  &::before {
    margin-right: 0.4em;
    content: "▲" / "";
  }

  &[aria-expanded="true"]::before {
    content: "▼" / "";
  }
}

.add {
  grid-area: add;
}

/* 中の表は、スクロールバーを除いた幅に合わせて並び方を変える */
.list {
  position: relative;
  grid-area: list;
  container-type: inline-size;
  overflow: auto;

  /* 欄へ移動した時に、欄が上に残る 2 段の見出しの行に隠れないようにする */
  scroll-padding-top: 3.25rem;

  .open > & {
    max-height: 38dvh;
  }
}

.names {
  display: flex;
  gap: var(--gap);
}

.candidate-name {
  display: flex;
  position: relative;
  flex: none;
  gap: var(--gap);
  align-items: center;
  max-width: 12em;
  min-height: calc(var(--control) * 1.2);
  padding: 0 0.7em;
  border: 1px solid var(--field-line);
  border-radius: var(--radius);
  background: var(--tint);

  & > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* 指で横へ動かした時は、候補を動かさずにスクロールする */
  & > button {
    touch-action: pan-x;
  }

  /* 名称をつかんでも動かせる */
  & > button::after {
    position: absolute;
    inset: 0;
    content: "";
  }
}

/* 中身が入る場所。スクロールする要素の端で切れないように、内側に描く */
:is(.talent-place, .candidate-name):is(.drops-before, .drops-after) {
  box-shadow: none;
  outline: 3px solid var(--main-text);
  outline-offset: -3px;
}

/* つかんだドラッグハンドルの上に重なっても、置く所を変えないようにする */
.hint {
  position: absolute;
  right: 0;
  bottom: 100%;
  padding: 0.1rem 0.6em;
  background: var(--main);
  color: var(--on-main);
  font-size: 0.8rem;
  pointer-events: none;
}
</style>
