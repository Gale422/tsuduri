<script setup lang="ts">
import { useId, useTemplateRef, watchPostEffect } from "vue";

/**
 * 上に項目名を、下に説明を出す入力欄。ほかの属性は入力欄に付ける。
 * problem は欄の値が使えない理由。ある間は、囲むフォームを送ろうとするとブラウザが理由を出して止める
 */
defineOptions({ inheritAttrs: false });
const { problem = "" } = defineProps<{ label: string; note?: string; problem?: string }>();
const value = defineModel<string>({ required: true });
const noteId = useId();

const input = useTemplateRef("input");
watchPostEffect(() => input.value!.setCustomValidity(problem));
</script>

<template>
  <div>
    <label>
      <span class="caption">{{ label }}</span>
      <input
        ref="input"
        v-model="value"
        v-bind="$attrs"
        :aria-describedby="note ? noteId : undefined"
      />
    </label>
    <p v-if="note" :id="noteId" class="note">{{ note }}</p>
  </div>
</template>

<style scoped>
label {
  display: flex;
  flex-direction: column;
}
</style>
