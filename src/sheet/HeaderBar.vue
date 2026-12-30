<script setup lang="ts">
import { useId, useTemplateRef } from "vue";
import SiteHeader from "../account/SiteHeader.vue";
import MarkupView from "../components/MarkupView";
import { rubiedLine } from "./formatting";
import { fullNameOf } from "./list";

/**
 * 入力画面のヘッダーとツールバー。game はゲームの略した名前。epithet は name がない時だけ出す。
 * viewUrl は閲覧画面のアドレスで、保存済みのシートだけが持つ。state は保存の状態を表す文
 */
defineProps<{
  game: string;
  gameName: string;
  name: string;
  kana: string;
  epithet: string;
  tabs: readonly string[];
  viewUrl?: string;
  state: string;
}>();
const tab = defineModel<string>("tab", { required: true });
const emit = defineEmits<{
  save: [];
  design: [];
  format: [];
  load: [];
  download: [];
  duplicate: [];
}>();

const menuId = useId();
const menu = useTemplateRef("menu");
</script>

<template>
  <SiteHeader :game="{ game, gameName }">
    <template #here>
      <p class="place crumb name">
        <ruby v-if="name && kana"><MarkupView :nodes="rubiedLine(name)" /><rt>{{ kana }}</rt></ruby>
        <MarkupView v-else-if="name" :nodes="rubiedLine(name)" />
        <MarkupView v-else-if="epithet" :nodes="rubiedLine(fullNameOf({ epithet }))" />
        <template v-else>（名称未入力）</template>
      </p>
    </template>

    <template #tools>
      <div role="tablist" class="tabs">
        <button
          v-for="title in tabs"
          :key="title"
          type="button"
          role="tab"
          :aria-selected="tab === title"
          @click="tab = title"
        >
          {{ title }}
        </button>
      </div>
      <div class="operations popup-scope">
        <span v-if="state" class="state" role="status">{{ state }}</span>
        <a v-if="viewUrl" class="plain" :href="viewUrl">閲覧画面</a>
        <button type="button" class="plain opener popup-anchor" :popovertarget="menuId">
          メニュー ▾
        </button>
        <!-- 項目の処理より先に閉じて、メニューのボタンにフォーカスを戻しておく -->
        <div :id="menuId" ref="menu" popover class="popup menu" @click.capture="menu?.hidePopover()">
          <button v-if="viewUrl" type="button" class="plain" @click="emit('load')">
            別のデータを開く
          </button>
          <button type="button" class="plain" @click="emit('download')">JSONデータを保存</button>
          <button v-if="viewUrl" type="button" class="plain" @click="emit('duplicate')">
            複製
          </button>
          <button type="button" class="plain" @click="emit('design')">
            シートデザインカスタム
          </button>
          <button type="button" class="plain" @click="emit('format')">テキスト整形ルール</button>
        </div>
        <button
          type="button"
          class="plain save"
          title="Ctrl+S でも保存できます"
          @click="emit('save')"
        >
          保存
        </button>
      </div>
    </template>
  </SiteHeader>
</template>

<style scoped>
.name {
  margin: 0;

  :deep(rt) {
    font: 0.6rem/1 var(--font);
  }
}

.tabs {
  display: flex;

  button {
    min-height: var(--tool-bar);
    padding: 0 1rem;
    border: 0;
    border-bottom: 3px solid transparent;
    background: none;
    color: inherit;
    white-space: nowrap;
    cursor: pointer;

    &:hover {
      background: var(--tint);
    }

    &[aria-selected="true"] {
      border-color: var(--main-text);
      color: var(--main-text);
      font-weight: bold;
    }
  }
}

.operations {
  display: flex;
  align-items: center;
  min-height: var(--tool-bar);
  margin-left: auto;
}

.menu:popover-open {
  display: grid;
}

/* 全部のボタンが 1 行に入る画面では、メニューにまとめずに並べる */
@media (width >= 88em) {
  .opener {
    display: none;
  }

  .menu {
    display: contents;
  }
}

.state {
  font-size: 0.75rem;
}

.save {
  padding: 0 1.5em;
  border-color: var(--main);
  background: var(--main);
  color: var(--on-main);
  font-weight: bold;

  &:hover {
    background: color-mix(in srgb, var(--main) 80%, var(--on-main));
  }
}

/* 1 行に入らない画面ではタブを最後の行に置く */
@media (width < 44em) {
  .tabs {
    order: 1;
    width: 100%;
  }
}
</style>
