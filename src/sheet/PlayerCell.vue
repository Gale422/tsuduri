<script setup lang="ts">
import { shortened } from "../common/text";

/** 一覧の行の、プレイヤー名のマス。長い名前は後ろを省く */
defineProps<{ player: string }>();
</script>

<template>
  <td>{{ shortened(player, 25) }}</td>
</template>
