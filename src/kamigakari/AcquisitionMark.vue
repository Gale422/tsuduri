<script setup lang="ts">
import type { TalentFrame, TalentFrameKind } from "./sheet";
import { frameNameOf } from "./talents";
import { levelName } from "./terms";

/**
 * 同じ場所の index 番目のタレントの、名称の左の記号。
 * 枠の種類と取得した世界干渉LV を表し、frame がなければ「候補」と出す
 */
defineProps<{ frame?: TalentFrame; index: number }>();

const marks: Partial<Record<TalentFrameKind, string>> = { 潜在: "潜在", 種族: "▲", 自動: "※" };
</script>

<template>
  <span v-if="index > 0" class="mark extra" title="上のタレントで取得したタレント">┗</span>
  <span v-else-if="frame" class="mark" :title="frameNameOf(frame)">
    {{ marks[frame.kind] ?? frame.level }}
    <small>{{ levelName(frame.level) }}</small>
  </span>
  <span v-else class="mark" title="枠に置いていないタレント">候補</span>
</template>

<style scoped>
.mark {
  display: flex;
  column-gap: 0.3em;
  color: color-mix(in srgb, var(--kind) 75%, var(--ink));
  font-weight: bold;

  small {
    font-size: 0.68rem;
    font-weight: normal;
  }
}

.extra {
  font-size: 1.1rem;
}
</style>
