<script setup lang="ts">
/**
 * 位置の基準になる親要素の右端に重ねて出すパネル。開いたまま後ろの画面を操作できる。
 * 重ねる相手より後ろに書く
 */
defineProps<{ title: string }>();
const open = defineModel<boolean>("open", { required: true });
</script>

<template>
  <aside v-if="open" :aria-label="title" @keydown.esc="open = false">
    <header>
      <h2>{{ title }}</h2>
      <button type="button" class="plain" @click="open = false">閉じる</button>
    </header>
    <div class="content"><slot></slot></div>
  </aside>
</template>

<style scoped>
aside {
  position: absolute;
  inset: 0 0 0 auto;
  display: flex;
  flex-direction: column;
  width: min(100%, max(28vw, 22rem));
  border-left: 3px solid var(--main);
  background: var(--sheet);
  box-shadow: -0.4rem 0 1.5rem rgb(0 0 0 / 22%);
}

header {
  display: flex;
  gap: var(--space);
  align-items: center;
  justify-content: space-between;
  padding: 0.25rem var(--space);
  border-bottom: 1px solid var(--line);
}

h2 {
  margin: 0;
  color: var(--main-text);
  font: bold 1rem/1.4 var(--serif);
}

.content {
  flex: 1;
  padding: var(--space);
  overflow-y: auto;
}
</style>
