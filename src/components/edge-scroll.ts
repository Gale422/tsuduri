import { dockedIn } from "./docked";

/** 端とみなす高さ（rem） */
const edgeHeight = 3;
/** いちばん速い時に 1 秒で動かす長さ（rem） */
const maxSpeed = 60;
/** 端に入ってから動かし始めるまでの時間（ミリ秒）。通り過ぎるだけでは動かさない長さにする */
const delay = 220;
/** 1 回で動かす長さを決める時に、前の回から過ぎたとみなす時間の上限（ミリ秒）。画面を描かない時間が続いた後に、大きく飛ばないようにする */
const longestFrame = 100;

/** 中身がはみ出していて、縦にスクロールできる要素か */
export function scrollsVertically(element: Element): element is HTMLElement {
  return (
    element.scrollHeight > element.clientHeight &&
    ["auto", "scroll"].includes(getComputedStyle(element).overflowY)
  );
}

const remPixels = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

/** scroller の見えている範囲の、画面での上と下の端。上の端に残る .headings と、下の端に残る useDocked の要素に隠れる所は含めない */
function visibleRangeOf(scroller: HTMLElement) {
  const { top, bottom } = scroller.getBoundingClientRect();
  const headings = [...scroller.querySelectorAll(".headings")]
    .map((each) => each.getBoundingClientRect())
    .filter((box) => box.top <= top + 1 && box.bottom > top);
  return {
    top: Math.max(top, ...headings.map((box) => box.bottom)),
    bottom: dockedIn(scroller)?.getBoundingClientRect().top ?? bottom,
  };
}

/** y が scroller の見えている範囲の端に、どれだけ入っているか。端の内側の線で 0、見えている範囲の境目とその外で 1 で、上の端なら負の数にする */
function depthAt(scroller: HTMLElement, y: number): number {
  const { top, bottom } = visibleRangeOf(scroller);
  if (bottom <= top) return 0;
  const edge = Math.min(edgeHeight * remPixels(), (bottom - top) / 4);
  if (y < top + edge) return Math.max(-1, (y - top - edge) / edge);
  if (y > bottom - edge) return Math.min(1, (y - bottom + edge) / edge);
  return 0;
}

/** scroller を、direction が正なら下へ、負なら上へ、まだスクロールできるか。0 なら偽 */
function hasRoom({ scrollTop, scrollHeight, clientHeight }: HTMLElement, direction: number) {
  return direction < 0 ? scrollTop > 0 : direction > 0 && scrollTop + clientHeight < scrollHeight - 1;
}

/**
 * 端でのスクロールを作る。返す関数を画面を描くたびに呼ぶと、y が見えている範囲の上か下の端にとどまっている間、その向きにスクロールする。
 * スクロールするのは、scrollers のうち、y が端にあってその向きにまだ動かせる、いちばん前のもの。
 * 見えている範囲には、上の端に残る .headings の要素と、下の端に残る useDocked の要素に隠れる所を含めない。
 * 端に深く入るほど速く動かす。now は画面を描く時刻（ミリ秒）
 */
export function createEdgeScroll() {
  /** 今いる端と、そこに入った時刻。端にいなければない */
  let stay: { scroller: HTMLElement; direction: number; since: number } | undefined;
  let before = 0;

  return (scrollers: readonly HTMLElement[], y: number, now: number) => {
    const elapsed = Math.min(now - before, longestFrame);
    before = now;
    const edge = scrollers
      .map((scroller) => ({ scroller, depth: depthAt(scroller, y) }))
      .find(({ scroller, depth }) => hasRoom(scroller, depth));
    if (!edge) {
      stay = undefined;
      return;
    }
    const { scroller, depth } = edge;
    const direction = Math.sign(depth);
    if (stay?.scroller !== scroller || stay.direction !== direction) {
      stay = { scroller, direction, since: now };
    }
    if (now - stay.since < delay) return;
    const top = (depth * maxSpeed * remPixels() * elapsed) / 1000;
    scroller.scrollBy({ top, behavior: "instant" });
  };
}
