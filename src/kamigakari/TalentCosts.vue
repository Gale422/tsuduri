<script setup lang="ts">
import { useId, useTemplateRef } from "vue";
import IconButton from "../components/IconButton.vue";
import NumberField from "../components/NumberField.vue";
import { removeRow } from "../components/removal";
import CostInput from "./CostInput.vue";
import type { Talent } from "./sheet";

/** タレントのコストの欄。ほかのタレントの効果で変わった後のコストも入力できる */
const talent = defineModel<Talent>({ required: true });
const menuId = useId();
const menu = useTemplateRef("menu");

/** 新しい「消費済みの個数」の欄の値 */
const basicPaidCount = 1;

const changes = [
  {
    name: "変更後のコスト",
    example: "「コストを『なし』に変更」のように、コストそのものが変わる",
    add: () => talent.value.changedCosts.push(""),
  },
  {
    name: "代替コスト",
    example: "「コスト：奇でも使用可能」のように、別のコストでも使える",
    add: () => talent.value.alternativeCosts.push(""),
  },
  {
    name: "消費済みの個数",
    example: "「コスト1個を消費済み扱い」のように、払わなくてよい分がある",
    add: () => talent.value.paidCounts.push(basicPaidCount),
  },
];
</script>

<template>
  <div class="costs popup-scope">
    <div class="line">
      <CostInput v-model="talent.cost" label="コスト" />
      <button type="button" class="plain change popup-anchor" :popovertarget="menuId">
        コスト変更
      </button>
    </div>
    <div v-for="(_, index) in talent.changedCosts" :key="`changed-${index}`" class="line">
      <span class="tag">変更後</span>
      <CostInput v-model="talent.changedCosts[index]!" label="変更後のコスト" />
      <IconButton
        icon="remove"
        label="変更後のコストを削除"
        @click="removeRow(talent.changedCosts, index, '')"
      />
    </div>
    <div v-for="(_, index) in talent.alternativeCosts" :key="`alternative-${index}`" class="line">
      <span class="tag">代替</span>
      <CostInput v-model="talent.alternativeCosts[index]!" label="代替コスト" />
      <span class="caption">でも可</span>
      <IconButton
        icon="remove"
        label="代替コストを削除"
        @click="removeRow(talent.alternativeCosts, index, '')"
      />
    </div>
    <div v-for="(_, index) in talent.paidCounts" :key="`paid-${index}`" class="line">
      <span class="tag">消費済み</span>
      <NumberField v-model="talent.paidCounts[index]!" label="消費済みの個数" min="1" />
      <span class="caption">個</span>
      <IconButton
        icon="remove"
        label="消費済みの個数を削除"
        @click="removeRow(talent.paidCounts, index, basicPaidCount)"
      />
    </div>
    <div :id="menuId" ref="menu" popover class="popup" @click="menu?.hidePopover()">
      <button
        v-for="{ name, example, add } in changes"
        :key="name"
        type="button"
        class="menu-item"
        @click="add"
      >
        <b>{{ name }}</b>
        <span class="caption">{{ example }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.costs {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.2rem;
}

.line {
  display: flex;
  gap: 0.2rem;
  align-items: center;

  .cost {
    flex: 1;
    min-width: 0;
  }

  .icon {
    padding: 0 0.1rem;
  }

  /* 変更後と代替のコストは、右の列の下の空いた所まで使って、書いた文字が読める幅にする */
  & + & .cost {
    min-width: 4.6em;
  }
}

/* 表の行の高さと欄の幅を変えないように、まわりに余白を空けない */
.change {
  flex: none;
  margin: 0;
  padding: 0 0.5em;
  font-size: 0.7rem;
}

.caption {
  flex: none;
}

.menu-item {
  display: grid;
}
</style>
