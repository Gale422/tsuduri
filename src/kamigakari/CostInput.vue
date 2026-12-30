<script setup lang="ts">
import { ref } from "vue";
import { vPopover } from "../components/popover";
import { costSymbols } from "./terms";

/** コストの入力欄。フォーカス中に表示するボタンでも、出目を「・」でつないで入力できる */
defineProps<{ label: string }>();
const value = defineModel<string>({ required: true });
const open = ref(false);

function add(symbol: string) {
  value.value =
    value.value === "" || value.value === "なし" ? symbol : `${value.value}・${symbol}`;
}

function removeLast() {
  value.value = value.value.split("・").slice(0, -1).join("・");
}
</script>

<template>
  <span class="cost popup-scope">
    <input
      v-model="value"
      type="text"
      autocomplete="off"
      class="popup-anchor"
      :aria-label="label"
      @focus="open = true"
      @blur="open = false"
      @keydown.esc="open = false"
    />
    <span
      v-if="open"
      v-popover
      popover="manual"
      class="popup symbols"
      @mousedown.prevent
    >
      <button
        v-for="symbol in costSymbols"
        :key="symbol"
        type="button"
        tabindex="-1"
        :class="{ wide: symbol.length > 1 }"
        @click="add(symbol)"
      >
        {{ symbol }}
      </button>
      <button type="button" tabindex="-1" class="wide" @click="value = 'なし'">なし</button>
      <button type="button" tabindex="-1" class="wide" @click="removeLast">1つ削除</button>
    </span>
  </span>
</template>

<style scoped>
.cost {
  display: block;
}

.symbols {
  display: grid;
  grid-template-columns: repeat(8, var(--control));
  gap: 0.25rem;
}

button {
  height: var(--control);
  padding: 0;
  border: 1px solid var(--field-line);
  border-radius: var(--radius);
  background: var(--field);
  cursor: pointer;

  &:hover {
    border-color: var(--main-text);
    background: var(--tint);
  }
}

.wide {
  grid-column: span 2;
}
</style>
