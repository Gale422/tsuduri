<script setup lang="ts">
import FormatPage from "../sheet/FormatPage.vue";
import { multilineFields } from "./boxes";
import { kamigakari } from "./game";
</script>

<!-- 神我狩のシートの、書式の説明の画面 -->
<template>
  <FormatPage :game="kamigakari" :multiline-fields />
</template>
