import type { DOMWrapper } from "@vue/test-utils";
import { vi } from "vitest";

type Handle = Pick<DOMWrapper<Element>, "element" | "trigger">;
type Target = Pick<DOMWrapper<Element>, "element">;

/** 番号が pointerId のポインターで、画面での高さ clientY の所にあるドラッグハンドルをつかむ。isPrimary は、1 本目の指かマウスか */
export async function grab(
  handle: Handle,
  { pointerId = 1, isPrimary = true, clientY = 0 } = {},
) {
  vi.spyOn(handle.element, "setPointerCapture").mockReturnValue();
  await handle.trigger("pointerdown", { button: 0, isPrimary, pointerId, clientY });
}

/** ドラッグハンドルをつかんでいるポインターを、target の上の、画面での高さ clientY の所へ動かす */
export async function moveOver(
  handle: Handle,
  target: Target,
  { pointerId = 1, clientY = 0 } = {},
) {
  document.elementFromPoint = () => target.element;
  await handle.trigger("pointermove", { buttons: 1, pointerId, clientY });
}

/** ドラッグハンドルをつかんでいるポインターを離す */
export const drop = (handle: Handle, { pointerId = 1 } = {}) =>
  handle.trigger("pointerup", { pointerId });

/** ドラッグハンドルをつかんで target の上へドラッグし、そこで離す */
export async function drag(handle: Handle, target: Target) {
  await grab(handle);
  await moveOver(handle, target);
  await drop(handle);
}
