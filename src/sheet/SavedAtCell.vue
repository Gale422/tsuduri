<script setup lang="ts">
import { japanTime } from "../common/date";

/** 一覧の行の、更新日時のマス。savedAt は 1970 年 1 月 1 日の 0 時（協定世界時）からの秒数で、null なら空にする */
defineProps<{ savedAt: number | null }>();
</script>

<template>
  <td>{{ savedAt === null ? "" : japanTime(savedAt) }}</td>
</template>

<style scoped>
td {
  white-space: nowrap;
}
</style>
