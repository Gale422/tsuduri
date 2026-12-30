import { watchEffect } from "vue";
import { designVariables } from "./design";
import type { SheetDesign } from "./design";

/** design が返す装飾設定をページ全体に当てて、変わるたびに当て直す */
export function usePageDesign(design: () => SheetDesign) {
  watchEffect(() => {
    for (const [name, value] of Object.entries(designVariables(design()))) {
      document.documentElement.style.setProperty(name, value);
    }
  });
}
