import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { Ref } from "vue";
import { copyOf } from "../common/rows";
import { unsavableReasonOf } from "./content";
import { discardDraft, keepDraft } from "./draft";
import type { EditingSheet } from "./draft";
import { saveSheet } from "./storage";

type SavingState = "" | "未保存" | "保存中..." | "保存完了";

/**
 * 編集中のシートの保存と、保存していない変更の管理をする。
 * シートを変えると未保存になり、未保存の間に画面を離れようとするとブラウザに確認を出させる。Ctrl+S でも保存する。
 * 一度も保存していないシートは、変えるたびに下書きを残す。
 * saved は一度でも保存したシートか、edited は今の編集中のシートを返す処理、afterSaving は保存が済むたびに呼ぶ処理。
 * 戻り値の isSaved は、一度でも保存したか。
 * discard は、保存していない変更と下書きを捨てたものとして扱い、次に変えるまで確認を出させない
 */
export function useSaving(
  game: string,
  id: string,
  saved: boolean,
  edited: () => EditingSheet,
  afterSaving: () => void,
): {
  state: Ref<SavingState>;
  isSaved: Ref<boolean>;
  save(): Promise<void>;
  discard(): void;
} {
  const state = ref<SavingState>("");
  const isSaved = ref(saved);
  watch(
    edited,
    (sheet) => {
      state.value = "未保存";
      if (!isSaved.value) keepDraft(game, { id, ...sheet });
    },
    { deep: true },
  );

  /** サーバーのシートの画像。分からない間は undefined */
  let savedImage = saved ? edited().image : undefined;
  let saving = false;

  async function send() {
    const { content, visibility, image } = edited();
    const sentImage = image === savedImage ? undefined : image;
    // 送ってから保存が済むまでは、サーバーのシートの画像が分からない
    if (sentImage !== undefined) savedImage = undefined;
    await saveSheet(game, id, copyOf({ content, visibility }), sentImage);
    savedImage = image;
  }

  /** 保存する。保存できない時は理由を知らせる。保存している間は何もしない */
  async function save() {
    if (saving) return;
    const reason = unsavableReasonOf(edited().content);
    if (reason) return alert(reason);
    saving = true;
    state.value = "保存中...";
    try {
      await send();
      // 送っている間に変えた所は、まだ保存していない
      if (state.value === "保存中...") state.value = "保存完了";
      isSaved.value = true;
      discardDraft(game, id);
      afterSaving();
    } catch (error) {
      state.value = "未保存";
      alert((error as Error).message);
    } finally {
      saving = false;
    }
  }

  function discard() {
    state.value = "";
    discardDraft(game, id);
  }

  async function saveByKey(event: KeyboardEvent) {
    if (!event.ctrlKey || event.key.toLowerCase() !== "s") return;
    event.preventDefault();
    if (event.repeat) return;
    // 欄を離れた時に値が決まる欄の、入力中の文字も保存する
    const field = document.activeElement as HTMLElement | null;
    field?.blur();
    field?.focus({ preventScroll: true });
    await nextTick();
    await save();
  }

  function confirmLeaving(event: BeforeUnloadEvent) {
    if (state.value === "未保存" || state.value === "保存中...") event.preventDefault();
  }

  onMounted(() => {
    window.addEventListener("keydown", saveByKey);
    window.addEventListener("beforeunload", confirmLeaving);
  });
  onBeforeUnmount(() => {
    window.removeEventListener("keydown", saveByKey);
    window.removeEventListener("beforeunload", confirmLeaving);
  });

  return { state, isSaved, save, discard };
}
