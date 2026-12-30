import type { Directive } from "vue";

/** 画面に加わった時に開く。popover 属性の付いた要素に付ける */
export const vPopover: Directive<HTMLElement> = {
  mounted: (element) => element.showPopover(),
};
