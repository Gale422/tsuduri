<script setup lang="ts">
/** 入力欄の上に項目名を出す */
defineProps<{ label: string }>();
</script>

<template>
  <div class="labeled">
    <span class="caption">{{ label }}</span>
    <slot></slot>
  </div>
</template>

<style scoped>
.labeled {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
</style>
