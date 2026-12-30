<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue";
import { valuesOf } from "../common/choice";
import type { ChoiceGroup } from "../common/choice";
import { vPopover } from "./popover";

/**
 * 入力候補を出すテキスト欄。候補を選んだ時と、入力を終えて欄を離れた時に、欄の文字が値になる。
 * 候補は、選ぶと値になる文字か、サブメニューに選択肢を並べる組。
 * クリックで開いた時は候補をすべて出す。
 * 入力中は、組の中の値も合わせた 1 列の候補のうち、入力した文字を含むものだけを出す。
 * invalid の間は欄をエラーの色にする
 */
const { suggestions } = defineProps<{
  suggestions: readonly (string | ChoiceGroup)[];
  label: string;
  placeholder?: string;
  invalid?: boolean;
}>();
const value = defineModel<string>({ required: true });

/** マウスを乗せてからサブメニューを開くまでの時間（ミリ秒）。斜めに通り過ぎた候補では開かない長さにする */
const hoverDelay = 130;

const listId = useId();
/** 欄に入力中の文字 */
const draft = ref(value.value);
watch(value, (text) => (draft.value = text));
const open = ref(false);
const filter = ref("");
/** キーかマウスで選んでいる候補の番号。なければ -1 */
const active = ref(-1);
/** 選んでいる候補のサブメニューを開いているか */
const opened = ref(false);
/** 開いているサブメニューの中で、キーで選んでいる選択肢の番号。なければ -1 */
const activeChoice = ref(-1);

const shown = computed(() =>
  filter.value === ""
    ? suggestions
    : suggestions
        .flatMap((each) => (typeof each === "string" ? each : valuesOf(each.choices)))
        .filter((text) => text.includes(filter.value)),
);
const expanded = computed(() => open.value && shown.value.length > 0);
const hasGroups = computed(() => shown.value.some((each) => typeof each !== "string"));

const idOf = (...numbers: number[]) => [listId, ...numbers].join("-");
/** 選んでいる候補か選択肢の要素の ID */
const activeId = computed(() => {
  if (!expanded.value || active.value < 0) return undefined;
  return activeChoice.value < 0 ? idOf(active.value) : idOf(active.value, activeChoice.value);
});

/** サブメニューを開くのを待っている候補の番号と、待つためのタイマー */
let waiting: { index: number; timer: ReturnType<typeof setTimeout> } | undefined;

/** マウスが index の候補の上にとどまったら、その候補を選んでサブメニューを開く。指で触れた時は、クリックで開くので何もしない */
function hover({ pointerType }: PointerEvent, index: number) {
  if (waiting?.index === index) return;
  leave();
  if (pointerType !== "mouse" || !hasGroups.value) return;
  if (active.value === index && opened.value) return;
  waiting = { index, timer: setTimeout(() => select(index, true), hoverDelay) };
}

function leave() {
  clearTimeout(waiting?.timer);
  waiting = undefined;
}

/** index の候補を選ぶ。-1 なら何も選ばない。opens が真で組なら、サブメニューを開いて choice 番目の選択肢を選ぶ */
function select(index: number, opens = false, choice = -1) {
  leave();
  active.value = index;
  opened.value = opens && typeof shown.value[index] === "object";
  activeChoice.value = choice;
}

/** キーで選んだ候補か選択肢を、見える所までスクロールする */
async function reveal() {
  await nextTick();
  if (!activeId.value) return;
  document.getElementById(activeId.value)?.scrollIntoView({ block: "nearest" });
}

/** text を含む候補の一覧を開く */
function show(text: string) {
  filter.value = text;
  select(-1);
  open.value = true;
}

function close() {
  leave();
  open.value = false;
}

function write(event: Event) {
  draft.value = (event.target as HTMLInputElement).value;
  show(draft.value);
}

function choose(text: string) {
  draft.value = text;
  value.value = text;
  close();
}

/** count 個のうちの index 番目から step だけ進めた番号。端では反対の端に戻る */
const stepped = (index: number, step: 1 | -1, count: number) =>
  index < 0 && step < 0 ? count - 1 : (index + step + count) % count;

/** 選ぶ候補を進める。サブメニューの中にいる時は、その中で進める */
function move(step: 1 | -1) {
  if (!expanded.value) return show("");
  const group = shown.value[active.value];
  if (typeof group === "object" && activeChoice.value >= 0) {
    select(active.value, true, stepped(activeChoice.value, step, group.choices.length));
  } else {
    select(stepped(active.value, step, shown.value.length));
  }
  reveal();
}

/** 選んでいる組のサブメニューへ入る。入れなければ false を返す */
function enter(): boolean {
  if (activeChoice.value >= 0 || typeof shown.value[active.value] !== "object") return false;
  select(active.value, true, 0);
  reveal();
  return true;
}

/** サブメニューを閉じて、元の候補へ戻る。サブメニューを開いていなければ false を返す */
function exit(): boolean {
  if (!opened.value) return false;
  select(active.value);
  return true;
}

/** 選んでいるものを値にする。組なら、そのサブメニューへ入る。何も選んでいなければ false を返す */
function decide(): boolean {
  const suggestion = shown.value[active.value];
  if (suggestion === undefined) return false;
  if (typeof suggestion === "string") choose(suggestion);
  else if (!enter()) choose(suggestion.choices[activeChoice.value]!.value);
  return true;
}

/** 候補を出している間だけ働くキー */
const actions: Partial<Record<string, () => boolean>> = {
  ArrowRight: enter,
  ArrowLeft: exit,
  Enter: decide,
};

function press(event: KeyboardEvent) {
  // 漢字への変換中のキーは、変換の操作のもの。229 は、Safari が変換を決めた Enter に付ける番号
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === "Escape") return close();
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    return move(event.key === "ArrowDown" ? 1 : -1);
  }
  if (expanded.value && actions[event.key]?.()) event.preventDefault();
}
</script>

<template>
  <span class="suggested popup-scope">
    <input
      :value="draft"
      type="text"
      role="combobox"
      autocomplete="off"
      class="popup-anchor"
      :placeholder
      :aria-label="label"
      :aria-invalid="invalid"
      aria-autocomplete="list"
      :aria-haspopup="hasGroups ? 'tree' : 'listbox'"
      :aria-expanded="expanded"
      :aria-controls="listId"
      :aria-activedescendant="activeId"
      @click="show('')"
      @input="write"
      @change="value = draft"
      @blur="close"
      @keydown="press"
    />
    <ul
      v-if="expanded"
      :id="listId"
      v-popover
      popover="manual"
      :role="hasGroups ? 'tree' : 'listbox'"
      :aria-label="label"
      tabindex="-1"
      class="popup suggestions"
      @mousedown.prevent
    >
      <template v-for="(suggestion, index) in shown" :key="index">
        <li
          v-if="typeof suggestion === 'string'"
          :id="idOf(index)"
          :role="hasGroups ? 'treeitem' : 'option'"
          :aria-selected="suggestion === value"
          :class="{ active: index === active }"
          @pointermove="hover($event, index)"
          @pointerleave="leave"
          @click="choose(suggestion)"
        >
          {{ suggestion }}
        </li>
        <li
          v-else
          :id="idOf(index)"
          role="treeitem"
          :aria-label="suggestion.label"
          :aria-expanded="index === active && opened"
          class="group popup-scope popup-anchor"
          :class="{ active: index === active }"
          @pointermove="hover($event, index)"
          @pointerleave="leave"
          @click="select(index, true)"
        >
          {{ suggestion.label }}
          <ul
            v-if="index === active && opened"
            v-popover
            popover="manual"
            role="group"
            tabindex="-1"
            class="popup submenu"
          >
            <li
              v-for="(choice, number) in suggestion.choices"
              :id="idOf(index, number)"
              :key="choice.value"
              role="treeitem"
              :aria-selected="choice.value === value"
              :class="{ active: number === activeChoice }"
              @click.stop="choose(choice.value)"
            >
              {{ choice.label }}
            </li>
          </ul>
        </li>
      </template>
    </ul>
  </span>
</template>

<style scoped>
.suggested {
  position: relative;
  display: block;

  /* 候補があることを示す矢印 */
  &::after {
    position: absolute;
    top: 50%;
    right: 0.5em;
    border: 0.3em solid transparent;
    border-top-color: var(--ink-soft);
    content: "";
    pointer-events: none;
    translate: 0 -25%;
  }
}

input {
  padding-right: 1.3em;
}

ul {
  list-style: none;
}

.suggestions {
  min-width: anchor-size(width);
  max-height: 30dvh;
}

/* 元の候補の横に、上をそろえて出す。入らない時は、反対の横か、下をそろえた所に出す */
.submenu {
  position-area: right span-bottom;
  position-try-fallbacks: flip-inline, flip-block, flip-block flip-inline;
  max-height: 60dvh;
  margin: 0 2px;
}

li {
  padding: 0.35em 0.7em;
  border-radius: var(--radius);
  cursor: pointer;

  &:hover,
  &.active {
    background: var(--tint);
  }

  &[aria-selected="true"] {
    font-weight: bold;
  }
}

.group {
  display: flex;
  gap: 1em;
  justify-content: space-between;

  &::after {
    color: var(--ink-soft);
    content: "›" / "";
  }
}
</style>
