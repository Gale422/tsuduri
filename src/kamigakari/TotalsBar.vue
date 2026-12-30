<script setup lang="ts">
import "./combat.css";
import { attackKindOf, combatNames, isCheckName } from "./terms";
import type { Totals } from "./totals";

/** 総計と移動と経験値を常に表示するフッター */
defineProps<{ totals: Totals }>();
</script>

<template>
  <footer>
    <dl class="values">
      <template v-for="name in combatNames" :key="name">
        <div
          v-for="{ weapon, withoutBattle, value } in totals.combat[name].totals"
          :key="weapon"
          :class="attackKindOf[name]"
        >
          <dt>{{ weapon }}{{ name }}</dt>
          <dd>
            <small v-if="isCheckName(name)">{{ totals.dice[name] }}D＋</small
            ><small v-if="withoutBattle" title="戦闘値の物Dを足していません">※</small>{{ value }}
          </dd>
        </div>
      </template>
      <div>
        <dt>戦闘／全力移動</dt>
        <dd>{{ totals.moves.戦闘移動.value }}／{{ totals.moves.全力移動.value }}</dd>
      </div>
    </dl>
    <p class="exp">
      <span>経験値[総計] <b>{{ totals.exp.gained.toLocaleString() }}</b></span>
      <span>− 世界干渉LV <b>{{ totals.exp.spent.toLocaleString() }}</b></span>
      <span>＝ 残り <b class="rest">{{ totals.exp.rest.toLocaleString() }}</b></span>
    </p>
  </footer>
</template>

<style scoped>
footer {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space);
  align-items: center;
  justify-content: space-evenly;
  padding: var(--gap) var(--space);
  border-top: 3px solid var(--main);
  background: var(--sheet);
  white-space: nowrap;
}

/* 1 行に入らない分は、値の並びだけを横にスクロールする */
.values {
  display: flex;
  gap: 0.15rem;
  max-width: 100%;
  margin: 0;
  overflow-x: auto;

  div {
    flex: none;
    min-width: 3.6em;
    padding: 0.1rem 0.5rem;
    border-radius: var(--radius);
    text-align: center;
  }
}

dt {
  font-size: 0.7rem;
  line-height: 1.3;
  opacity: 0.85;
}

dd {
  margin: 0;
  font-size: 1.125rem;
  font-weight: bold;
  line-height: 1.3;

  small {
    font-size: 0.7rem;
    font-weight: normal;
  }
}

.exp {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.5em;
  align-items: baseline;
  margin: 0;
}

.rest {
  color: var(--main-text);
  font-size: 1.2rem;
}
</style>
