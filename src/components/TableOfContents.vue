<script setup lang="ts">
import { onWatcherCleanup, ref, watch } from "vue";

/**
 * 目次。titles はセクションの ID から見出しを引く。
 * scroller はセクションをスクロールする要素。表示中のセクションを強調し、押したセクションまで移動する
 */
const { titles, scroller } = defineProps<{
  titles: Readonly<Record<string, string>>;
  scroller: HTMLElement | null;
}>();
const current = ref("");

/** 上から 10 分の 1 の位置にあるセクションを表示中とし、最後までスクロールしたら最後のセクションとする */
function follow() {
  if (!scroller) return;
  const ids = Object.keys(titles);
  const line = scroller.getBoundingClientRect().top + scroller.clientHeight / 10;
  const passed = ids.findLast((id) => {
    const element = document.getElementById(id);
    return element !== null && element.getBoundingClientRect().top < line;
  });
  const atEnd =
    scroller.scrollTop > 0 &&
    scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
  current.value = (atEnd ? ids.at(-1) : passed) ?? ids[0] ?? "";
}

/** セクションまで移動して、枠を一瞬強調する */
function visit(id: string) {
  const element = document.getElementById(id);
  element?.scrollIntoView();
  element?.animate(
    [{ outline: "3px solid var(--main-text)" }, { outline: "3px solid transparent" }],
    { duration: 1200 },
  );
}

watch(
  () => scroller,
  (element) => {
    follow();
    element?.addEventListener("scroll", follow, { passive: true });
    onWatcherCleanup(() => element?.removeEventListener("scroll", follow));
  },
  { immediate: true },
);
</script>

<template>
  <nav aria-label="目次">
    <a
      v-for="(title, id) in titles"
      :key="id"
      :href="`#${id}`"
      :aria-current="id === current"
      @click.prevent="visit(id)"
    >
      {{ title }}
    </a>
  </nav>
</template>

<style scoped>
/* 縦線に、見出しごとの目盛りを付ける */
nav {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: var(--gap) 0;
  font-size: 0.78rem;
  white-space: nowrap;

  &::before {
    position: absolute;
    inset: 0 auto 0 0.4em;
    border-left: 2px solid var(--field-line);
    content: "";
  }
}

a {
  position: relative;
  padding: 0.4em 0.3em 0.4em 1.9em;
  color: var(--ink-soft);
  line-height: 1.4;
  text-decoration: none;

  &::before {
    position: absolute;
    top: 50%;
    left: 0;
    width: 1em;
    border-top: 2px solid var(--field-line);
    content: "";
    transition:
      width 0.15s,
      border-color 0.15s;
    translate: 0 -50%;
  }

  &:hover {
    color: var(--ink);
  }

  &[aria-current="true"] {
    color: var(--main-text);
    font-weight: bold;

    &::before {
      width: 1.6em;
      border-top: 4px solid var(--main-text);
    }
  }
}
</style>
