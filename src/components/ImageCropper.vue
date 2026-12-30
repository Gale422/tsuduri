<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef } from "vue";
import { clamp } from "../common/clamp";
import { shrunkImage } from "./still-image";
import type { Area, ImageLimits } from "./still-image";

/**
 * 画像のファイルの残す範囲を、画像の上で枠を動かして選ぶ窓。画像を読み込めると開く。
 * 枠の高さに対する幅の割合はいつも ratio で、初めの枠は画像に収まるいちばん大きいもの。
 * 範囲を決めると、limits に収まる静止画の data: の URL を crop で渡す。やめると cancel、画像として読めないと unreadable を起こす
 */
const { file, ratio, limits } = defineProps<{ file: File; ratio: number; limits: ImageLimits }>();
const emit = defineEmits<{ crop: [url: string]; cancel: []; unreadable: [] }>();

interface Point {
  x: number;
  y: number;
}

/** 枠の角。x は右なら 1 で左なら -1、y は下なら 1 で上なら -1 */
interface Corner {
  x: 1 | -1;
  y: 1 | -1;
}

const corners: readonly Corner[] = [
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: 1, y: 1 },
];

const url = URL.createObjectURL(file);
onBeforeUnmount(() => URL.revokeObjectURL(url));

const dialog = useTemplateRef("dialog");
// 外れる前に閉じると、開く前にフォーカスのあった要素にフォーカスが戻る
onBeforeUnmount(() => dialog.value!.close());
const image = useTemplateRef("image");
/** 枠の中の範囲 */
const area = ref<Area>({ left: 0, top: 0, right: 1, bottom: 1 });

/** 枠の幅に対する高さ。どちらも画像の大きさに対する割合で数える */
function tallness(): number {
  const { naturalWidth, naturalHeight } = image.value!;
  return naturalWidth / naturalHeight / ratio;
}

/** 画像に収まるいちばん大きい枠の幅 */
const largestWidth = () => Math.min(1, 1 / tallness());

/** 枠を左右の中央の上寄りに置いて、窓を開く */
function open() {
  const width = largestWidth();
  const height = width * tallness();
  // 画像の上のほうにある顔が入りやすい高さにする
  const [left, top] = [(1 - width) / 2, (1 - height) * 0.2];
  area.value = { left, top, right: left + width, bottom: top + height };
  dialog.value!.showModal();
}

/** ポインターの、画像の中の位置 */
function pointOf({ clientX, clientY }: PointerEvent): Point {
  const { left, top, width, height } = image.value!.getBoundingClientRect();
  return { x: (clientX - left) / width, y: (clientY - top) / height };
}

/** from の枠を by だけ動かした範囲。画像の外へは出さない */
function shifted(from: Area, by: Point): Area {
  const x = clamp(by.x, -from.left, 1 - from.right);
  const y = clamp(by.y, -from.top, 1 - from.bottom);
  return {
    left: from.left + x,
    top: from.top + y,
    right: from.right + x,
    bottom: from.bottom + y,
  };
}

/**
 * from の枠の corner を by に合わせて動かし、向かいの角を留めたまま、縦横比を変えずに広げるか縮めた範囲。
 * 画像の外へは広げず、いちばん大きい枠の 10 分の 1 より小さくしない
 */
function resized(from: Area, corner: Corner, by: Point): Area {
  const tall = tallness();
  const roomX = corner.x > 0 ? 1 - from.left : from.right;
  const roomY = corner.y > 0 ? 1 - from.top : from.bottom;
  const growth = (by.x * corner.x + (by.y * corner.y) / tall) / 2;
  const width = clamp(
    from.right - from.left + growth,
    largestWidth() / 10,
    Math.min(roomX, roomY / tall),
  );
  const height = width * tall;
  const left = corner.x > 0 ? from.left : from.right - width;
  const top = corner.y > 0 ? from.top : from.bottom - height;
  return { left, top, right: left + width, bottom: top + height };
}

/** 枠をつかんでいるポインターと、つかんだ時の位置と範囲。角をつかんでいれば corner もある。つかんでいなければない */
let drag: { pointerId: number; start: Point; from: Area; corner?: Corner } | undefined;

/** マウスの主ボタンか 1 本目の指で、枠の角か、corner がなければ枠の全体をつかむ */
function grab(event: PointerEvent, corner?: Corner) {
  const { button, isPrimary, pointerId } = event;
  if (button !== 0 || !isPrimary) return;
  (event.currentTarget as Element).setPointerCapture(pointerId);
  drag = { pointerId, start: pointOf(event), from: area.value, corner };
}

/** つかんだ枠か角を、ポインターに合わせて動かす */
function move(event: PointerEvent) {
  if (event.pointerId !== drag?.pointerId) return;
  const { start, from, corner } = drag;
  const { x, y } = pointOf(event);
  const by = { x: x - start.x, y: y - start.y };
  area.value = corner ? resized(from, corner, by) : shifted(from, by);
}

/** 枠をつかんでいるポインターが離れたら、動かすのを終える */
function lose({ pointerId }: PointerEvent) {
  if (pointerId === drag?.pointerId) drag = undefined;
}

const percent = (value: number) => `${value * 100}%`;
</script>

<template>
  <dialog ref="dialog" aria-label="画像の残す範囲" @close="emit('cancel')">
    <p>枠の中が残ります。枠をつかむと動かせて、角をつかむと大きさを変えられます。</p>
    <div class="stage" @mousedown.prevent>
      <img ref="image" :src="url" alt="" @load="open" @error="emit('unreadable')" />
      <div
        class="area"
        :style="{
          inset: [area.top, 1 - area.right, 1 - area.bottom, area.left].map(percent).join(' '),
        }"
        @pointerdown="grab($event)"
        @pointermove="move"
        @lostpointercapture="lose"
      >
        <span
          v-for="corner in corners"
          :key="`${corner.x} ${corner.y}`"
          :class="{ right: corner.x > 0, bottom: corner.y > 0 }"
          @pointerdown.stop="grab($event, corner)"
        ></span>
      </div>
    </div>
    <div class="actions">
      <button type="button" class="plain" @click="emit('cancel')">やめる</button>
      <button
        type="button"
        class="plain"
        @click="emit('crop', shrunkImage(image!, area, limits, file.type))"
      >
        この範囲を残す
      </button>
    </div>
  </dialog>
</template>

<style scoped>
p {
  margin: 0 0 var(--space);
}

.stage {
  position: relative;
  width: fit-content;
  margin: 0 auto;
  overflow: hidden;
}

img {
  display: block;
  max-width: 100%;
  max-height: 72dvh;
}

/* 残らない所は、枠の外側の影で暗くする */
.area {
  position: absolute;
  outline: 2px dashed #fff;
  outline-offset: -2px;
  box-shadow: 0 0 0 100vmax rgb(0 0 0 / 55%);
  cursor: move;
  touch-action: none;

  /* 枠を小さくしても、角どうしの間に枠をつかむ所を残す */
  span {
    position: absolute;
    top: 0;
    left: 0;
    width: min(1.6rem, 35%);
    aspect-ratio: 1;
    border: 2px solid #fff;
    background: var(--main);
    cursor: nwse-resize;

    &.right {
      right: 0;
      left: auto;
    }

    &.bottom {
      top: auto;
      bottom: 0;
    }

    &.right:not(.bottom),
    &.bottom:not(.right) {
      cursor: nesw-resize;
    }
  }
}

.actions {
  display: flex;
  justify-content: end;
  margin-top: var(--space);
}
</style>
