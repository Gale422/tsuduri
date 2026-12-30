<script setup lang="ts">
import { computed } from "vue";
import "./combat.css";
import { attackKindOf, isCheckName } from "./terms";
import type { Attack, Totals } from "./totals";

/** 武器攻撃の判定とダメージ。dice は判定のダイス数 */
const { attack } = defineProps<{ attack: Attack; dice: Totals["dice"] }>();

const caption = computed(() => {
  const { kind, usedInTotals, weaponCount } = attack;
  if (!usedInTotals) return "この武器だけを装備した時の武器攻撃";
  return weaponCount > 1 ? `装備中の${kind} ${weaponCount} つを合わせた攻撃` : "武器攻撃";
});
</script>

<template>
  <p class="attack">
    <span class="caption">{{ caption }}</span>
    <span
      v-for="{ name, value } in [attack.check, attack.damage]"
      :key="name"
      :class="attackKindOf[name]"
    >
      {{ name }}
      <b><small v-if="isCheckName(name)">{{ dice[name] }}D＋</small>{{ value }}</b>
    </span>
  </p>
</template>

<style scoped>
.attack {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.6em;
  align-items: center;
  justify-content: end;
  margin: 0 0 0 auto;

  :is(.物理攻撃, .魔法攻撃) {
    padding: 0.1rem 0.6em;
    border-radius: var(--radius);
  }

  b {
    font-size: 1.1rem;
  }

  small {
    font-weight: normal;
  }
}
</style>
