import { mount } from "@vue/test-utils";
import { expect, it, vi } from "vitest";
import DarkModeButton from "../../src/components/DarkModeButton.vue";

it("押すたびにページの明るさを切り替えて、次に開いた時も覚えている", async () => {
  const button = mount(DarkModeButton);
  const states = [];
  for (let count = 0; count < 3; count++) {
    vi.resetModules();
    const { dark } = await import("../../src/components/dark-mode");
    const { colorScheme } = document.documentElement.style;
    states.push([button.attributes("aria-label"), colorScheme, dark.value]);
    await button.trigger("click");
  }
  expect(states).toEqual([
    ["ダークモード", "light", false],
    ["ライトモード", "dark", true],
    ["ダークモード", "light", false],
  ]);
});
