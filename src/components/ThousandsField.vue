<script setup lang="ts">
import { ref } from "vue";
import { halfWidthExpression } from "../common/expression";
import { withThousands } from "../common/text";

/**
 * 中の整数を 3 桁ごとに「,」で区切って出す、文字の入力欄。
 * 値は、全角で書いた数字と式の記号を半角にして、「,」を除いたもの。
 * 書いている間は書いたままの文字を出し、欄を離れると値を区切って出す
 */
defineProps<{ label: string }>();
const value = defineModel<string>({ required: true });
const written = ref<string>();

function take(event: Event) {
  written.value = (event.target as HTMLInputElement).value;
  value.value = halfWidthExpression(written.value).replaceAll(",", "");
}
</script>

<template>
  <input
    type="text"
    :value="written ?? withThousands(value)"
    :aria-label="label"
    @input="take"
    @blur="written = undefined"
  />
</template>
