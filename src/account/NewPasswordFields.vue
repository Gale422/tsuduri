<script setup lang="ts">
import { ref } from "vue";
import LabeledInput from "../components/LabeledInput.vue";
import { isLongPassword, passwordMinimum } from "./password";

/** 新しいパスワードを 2 回書く欄。使えないパスワードの間は、囲むフォームを送れない */
const password = defineModel<string>({ required: true });
const repeated = ref("");
</script>

<template>
  <LabeledInput
    v-model="password"
    label="新しいパスワード"
    :note="`${passwordMinimum} 文字以上`"
    :problem="
      isLongPassword(password) ? '' : `パスワードは ${passwordMinimum} 文字以上にしてください。`
    "
    type="password"
    autocomplete="new-password"
    required
  />
  <LabeledInput
    v-model="repeated"
    label="新しいパスワード（もう一度）"
    :problem="repeated === password ? '' : '1 つ上の欄のパスワードと違います。'"
    type="password"
    autocomplete="new-password"
    required
  />
</template>
