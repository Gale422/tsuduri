<script setup lang="ts">
import SectionFrame from "./SectionFrame.vue";

/** 見出しを押すと折りたためるセクション。tools は見出しの右に出す */
defineProps<{ id: string; title: string }>();
const open = defineModel<boolean>("open", { default: true });
defineSlots<{ tools?(): unknown; default(): unknown }>();
</script>

<template>
  <SectionFrame :id :title :folded="!open">
    <template #heading>
      <button type="button" :aria-expanded="open" @click="open = !open">{{ title }}</button>
    </template>
    <template #tools><slot name="tools"></slot></template>
    <slot></slot>
  </SectionFrame>
</template>

<style scoped>
button {
  width: 100%;
  border: 0;
  background: none;
  letter-spacing: inherit;
  text-align: left;
  cursor: pointer;

  /* 折りたたみの状態を示す矢印 */
  &::before {
    display: inline-block;
    width: 0.45em;
    height: 0.45em;
    margin: 0 0.6em 0.1em 0.1em;
    border: solid var(--main-text);
    border-width: 0 2px 2px 0;
    content: "";
    rotate: -45deg;
    transition:
      rotate 0.15s,
      translate 0.15s;
  }

  &[aria-expanded="true"]::before {
    rotate: 45deg;
    translate: 0 -0.15em;
  }
}
</style>
