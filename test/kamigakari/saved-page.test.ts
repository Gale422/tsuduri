import { expect, it } from "vitest";
import { officialLatentTraits } from "../../game-data/kamigakari/latent-traits";
import { newSheet } from "../../src/kamigakari/sheet";
import type { ViewOpening } from "../../src/sheet/api";

it("保存した HTML は、書き入れてあるシートを、公式の潜在特性と一緒に出す", async () => {
  const opening: ViewOpening = {
    playerName: "遊ぶ人",
    secrecy: "",
    version: { savedAt: 0, name: "" },
    content: { ...newSheet(), name: "名" },
    image: "",
    isAuthor: false,
    isPast: false,
  };
  document.body.innerHTML = '<div id="app"></div><script type="application/json" id="opening"></script>';
  document.getElementById("opening")!.textContent = JSON.stringify(opening);
  await import("../../src/kamigakari/saved-page");
  expect(document.querySelector("h1")!.textContent).toBe("名");
  const names = [...document.querySelectorAll("#talents .talent b")].map((name) => name.textContent.trim());
  expect(names).toEqual(officialLatentTraits.map(({ name }) => name));
});
