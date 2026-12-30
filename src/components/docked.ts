import { inject, onMounted, onUnmounted, provide, ref } from "vue";
import type { InjectionKey, Ref } from "vue";

const dockedHeightKey: InjectionKey<Ref<number>> = Symbol();

/** スクロールする要素の下の端に重なって残る要素の、画面での高さ。子孫の部品が useDocked で知らせるまでは 0 */
export function provideDockedHeight(): Readonly<Ref<number>> {
  const height = ref(0);
  provide(dockedHeightKey, height);
  return height;
}

/** useDocked に渡した要素に付ける属性 */
const dockedMark = "data-docked";

/** useDocked に渡した要素のうち、scroller の下の端に今重なっているもの。なければ undefined */
export function dockedIn(scroller: Element): Element | undefined {
  const edge = scroller.getBoundingClientRect().bottom;
  return [...scroller.querySelectorAll(`[${dockedMark}]`)].find((each) => {
    const { top, bottom } = each.getBoundingClientRect();
    return top < edge && bottom >= edge - 1;
  });
}

/**
 * element を、スクロールする要素の下の端に重なって残る要素とし、data-docked の属性を付ける。
 * 高さが変わるたびに、provideDockedHeight を呼んだ祖先の部品に知らせる。祖先がなければ知らせない
 */
export function useDocked(element: Readonly<Ref<HTMLElement | null>>) {
  const height = inject(dockedHeightKey, ref(0));
  const observer = new ResizeObserver(() => {
    height.value = element.value?.offsetHeight ?? 0;
  });
  onMounted(() => {
    element.value!.setAttribute(dockedMark, "");
    observer.observe(element.value!);
  });
  onUnmounted(() => observer.disconnect());
}
