<script setup lang="ts">
/** 見出しと中身のセクション。heading は title の代わりに出す見出し、tools は見出しの右に出す。folded なら見出しだけを出す */
defineProps<{ id: string; title: string; folded?: boolean }>();
defineSlots<{ heading?(): unknown; tools?(): unknown; default(): unknown }>();
</script>

<template>
  <section :id class="box">
    <header>
      <h2>
        <slot name="heading"><span>{{ title }}</span></slot>
      </h2>
      <div v-show="!folded" class="tools"><slot name="tools"></slot></div>
    </header>
    <div v-show="!folded" class="content"><slot></slot></div>
  </section>
</template>

<style scoped>
.box {
  scroll-margin-top: var(--space);
}

header {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space);
  align-items: center;
  padding: 0 var(--space);
}

/* 見出しが 1 行に収まらない時は、.tools を次の行に送る */
h2 {
  flex: auto;
  margin: 0;
  color: var(--main-text);
  font: bold 1.06rem/1.3 var(--serif);
  letter-spacing: 0.06em;
}

h2 > span,
h2 > :slotted(*) {
  display: block;
  padding: 0.4rem 0 0.3rem;
}

.tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin-left: auto;
}

.content {
  padding: 0.25rem var(--space) var(--space);
}

.content > :slotted(h3) {
  margin: calc(var(--space) * 1.5) 0 0;
  font-size: 0.95rem;
}

.content > :slotted(h3:first-child) {
  margin-top: 0;
}
</style>
