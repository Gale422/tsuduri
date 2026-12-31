<script setup lang="ts">
import TextBox from "./TextBox.vue";
import { tidiedTransactions } from "./transactions";

/**
 * 収支履歴を書くセクション。「::」に続けて書いた金額は、書き終えると半角にして 3 桁ごとに区切る。
 * money は金額を足し引きする先の名前、placeholder は記入例、note は注記の後ろに続ける文
 */
defineProps<{ id: string; title: string; money: string; placeholder: string; note: string }>();
const text = defineModel<string>({ required: true });
</script>

<template>
  <TextBox :id v-model="text" :title :placeholder :tidy="tidiedTransactions">
    <p class="note">「::」に続けて書いた金額が{{ money }}に加減算されます。{{ note }}</p>
  </TextBox>
</template>
