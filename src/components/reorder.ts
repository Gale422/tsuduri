import { nextTick, onScopeDispose, readonly, ref, useId } from "vue";
import { clamp } from "../common/clamp";
import { dockedIn } from "./docked";
import { createEdgeScroll, scrollsVertically } from "./edge-scroll";

/** ドラッグハンドルをつかんでいるポインター */
interface Grip {
  id: number;
  /** つかんでいるハンドル */
  handle: HTMLElement;
  /** 画面での位置 */
  x: number;
  y: number;
  /** つかんでから動かしたか */
  moved: boolean;
  /** ハンドルを含む、いちばん外側の縦にスクロールする要素 */
  area: HTMLElement | undefined;
}

/** element とその祖先を、近い順に並べる */
function lineageOf(element: Element | null): Element[] {
  const lineage: Element[] = [];
  for (let each = element; each; each = each.parentElement) lineage.push(each);
  return lineage;
}

/** ポインターのある所の要素。area の外にある時は、area の中のいちばん近い所の要素 */
function elementAt({ x, y, area }: Grip): Element | null {
  if (!area) return document.elementFromPoint(x, y);
  const { left, top, right, bottom } = area.getBoundingClientRect();
  return document.elementFromPoint(clamp(x, left, right - 1), clamp(y, top, bottom - 1));
}

/**
 * ハンドルのドラッグで行を並べ替える。行をドロップした時と、ハンドルで上下の矢印キーを押した時に move を呼ぶ。
 * ドラッグしたままスクロールする要素の上か下の端にとどまると、その向きにスクロールする。
 * つかんだ時はそのハンドルに、行を動かした後は動いた行のハンドルに、フォーカスを移す。
 * 行の要素に row(行の番号)、ハンドルの要素に handle(行の番号) を付ける。
 * neighbor は、矢印キーで動かす先の行の番号を返す。動かせる先がなければ undefined を返す。
 * dragged は、ドラッグしている行の番号。ドラッグしていない間は undefined
 */
export function useReorder(
  move: (from: number, to: number) => void,
  neighbor: (index: number, step: 1 | -1) => number | undefined = (index, step) => index + step,
) {
  const group = useId();
  const rowSelector = `[data-reorder="${group}"]`;
  const from = ref<number>();
  const to = ref<number>();
  let grip: Grip | undefined;
  let frame = 0;

  /** element を含む行の番号。なければ undefined */
  function indexAt(element: Element | null): number | undefined {
    const row = element?.closest<HTMLElement>(rowSelector);
    return row ? Number(row.dataset.index) : undefined;
  }

  /** つかんでいるハンドルの行を動かす元に、element のある行を動かす先にする。element が行の中になければ、先は前のままにする */
  function aim({ handle }: Grip, element: Element | null) {
    from.value = indexAt(handle);
    to.value = indexAt(element) ?? to.value;
  }

  /** element の祖先のうち、行を含んで縦にスクロールするものを、近い順に並べる。行を置ける要素が下の端に重なっている時は、その中からは外へたどらない */
  function scrollersOf(element: Element | null): HTMLElement[] {
    const holdsRow = (each: Element) => each.matches(rowSelector) || each.querySelector(rowSelector);
    const scrollers: HTMLElement[] = [];
    for (const each of lineageOf(element)) {
      if (!scrollsVertically(each) || !holdsRow(each)) continue;
      const docked = dockedIn(each);
      if (docked?.contains(element) && holdsRow(docked)) break;
      scrollers.push(each);
    }
    return scrollers;
  }

  /** マウスの主ボタンか、1 本目の指でハンドルをつかむ */
  function grab(event: PointerEvent) {
    const { button, isPrimary, pointerId: id, clientX: x, clientY: y } = event;
    if (button !== 0 || !isPrimary) return;
    // 前に離したことが届いていなければ、ここで終える
    release();
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture(id);
    handle.focus({ preventScroll: true });
    const area = lineageOf(handle).findLast(scrollsVertically);
    const taken: Grip = { id, handle, x, y, moved: false, area };
    grip = taken;
    aim(taken, null);

    const scrollAtEdge = createEdgeScroll();
    frame = requestAnimationFrame(function draw(now) {
      const element = taken.moved ? elementAt(taken) : null;
      scrollAtEdge(scrollersOf(element), taken.y, now);
      aim(taken, element);
      frame = requestAnimationFrame(draw);
    });
    // つかんだハンドルが画面から消えると、ハンドルではなく document に届く
    document.addEventListener("lostpointercapture", lose);
  }

  function release() {
    document.removeEventListener("lostpointercapture", lose);
    cancelAnimationFrame(frame);
    grip = undefined;
    from.value = undefined;
    to.value = undefined;
  }

  function lose({ pointerId }: PointerEvent) {
    if (pointerId === grip?.id) release();
  }

  onScopeDispose(release);

  /** 画面を描き直した後に、index の行のハンドルにフォーカスを移す */
  async function focusHandle(index: number, options?: FocusOptions) {
    await nextTick();
    document
      .querySelector<HTMLElement>(`${rowSelector}[data-index="${index}"] [data-handle="${group}"]`)
      ?.focus(options);
  }

  function step(event: KeyboardEvent, index: number, direction: 1 | -1) {
    event.preventDefault();
    const next = neighbor(index, direction);
    if (next === undefined) return;
    move(index, next);
    focusHandle(next);
  }

  const row = (index: number) => ({
    "data-reorder": group,
    "data-index": index,
    class: {
      "is-dragged": from.value === index,
      "drops-before": to.value === index && from.value! > index,
      "drops-after": to.value === index && from.value! < index,
    },
  });

  const handle = (index: number) => ({
    "data-handle": group,
    onPointerdown: grab,
    onPointermove({ pointerId, clientX, clientY, buttons }: PointerEvent) {
      if (pointerId !== grip?.id) return;
      // 知らせの窓が出ている間に離すと、離したことが届かない
      if (buttons === 0) return release();
      Object.assign(grip, { x: clientX, y: clientY, moved: true });
      aim(grip, elementAt(grip));
    },
    onPointerup({ pointerId }: PointerEvent) {
      if (pointerId !== grip?.id) return;
      const [source, target] = [indexAt(grip.handle), to.value];
      release();
      if (source === undefined || target === undefined || target === source) return;
      move(source, target);
      focusHandle(target, { preventScroll: true });
    },
    /** 選択中の文字のドラッグが、代わりに始まらないようにする */
    onDragstart: (event: DragEvent) => event.preventDefault(),
    onKeydown(event: KeyboardEvent) {
      if (grip) return;
      if (event.key === "ArrowUp") step(event, index, -1);
      if (event.key === "ArrowDown") step(event, index, 1);
    },
  });

  return { row, handle, dragged: readonly(from) };
}
