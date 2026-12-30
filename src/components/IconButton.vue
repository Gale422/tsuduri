<script setup lang="ts">
/** アイコンだけのボタン。label はツールチップと読み上げで伝える名前 */
defineProps<{ icon: "handle" | "copy" | "remove"; label: string }>();

const paths = {
  handle: "M6 3h.01M10 3h.01M6 8h.01M10 8h.01M6 13h.01M10 13h.01",
  copy: "M5.5 5.5v-3h8v8h-3M2.5 5.5h8v8h-8z",
  remove: "M4 4l8 8M12 4l-8 8",
};
</script>

<template>
  <button type="button" :class="['icon', icon]" :aria-label="label" :title="label">
    <svg viewBox="0 0 16 16" aria-hidden="true"><path :d="paths[icon]" /></svg>
  </button>
</template>

<style scoped>
.icon {
  display: grid;
  flex: none;
  place-items: center;
  height: var(--control);
  padding: 0 0.3rem;
  border: 0;
  border-radius: var(--radius);
  background: none;
  color: var(--ink-soft);
  cursor: pointer;

  &:hover {
    background: var(--tint);
    color: var(--ink);
  }
}

svg {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-width: 1.6;
}

.remove:hover {
  background: var(--error-tint);
  color: var(--error);
}

.handle {
  padding: 0 0.1rem;
  cursor: grab;
  touch-action: none;

  &:active {
    cursor: grabbing;
  }

  svg {
    stroke-width: 2.4;
  }
}
</style>
