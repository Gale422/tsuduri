import { computed, ref } from "vue";

/** 畳まずに出すセッションの数の上限と、畳む時に残す数 */
const openLimit = 7;
const keptCount = 5;

/** セッション履歴の畳み方。長い履歴だけを畳めて、初めは畳んで最後のほうのセッションだけを出す */
export function useSessionFold<Session>(sessions: readonly Session[]) {
  const isLong = sessions.length > openLimit;
  const isFolded = ref(isLong);
  const shown = computed(() => (isFolded.value ? sessions.slice(-keptCount) : sessions));
  return { isLong, isFolded, shown };
}
