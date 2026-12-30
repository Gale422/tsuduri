import type { Directive } from "vue";

/**
 * 画面に加わった時に開き、外れる前に閉じる。dialog に付ける。
 * 外れる前に閉じるので、開く前にフォーカスのあった要素にフォーカスが戻る
 */
export const vModal: Directive<HTMLDialogElement> = {
  mounted: (dialog) => dialog.showModal(),
  beforeUnmount: (dialog) => dialog.close(),
};
