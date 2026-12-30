import { expect, it } from "vitest";
import type { ViewOpening } from "../../src/sheet/api";
import { showSavedPage } from "../../src/sheet/saved-page";
import { sampleSheet } from "../sample-game/game";
import ViewPage from "../sample-game/ViewPage.vue";

it("保存した HTML では、サイトの中へのリンクだけを押しても開かないようにする", () => {
  const opening: ViewOpening = {
    playerName: "遊ぶ人",
    secrecy: "",
    version: { savedAt: 0, name: "" },
    content: sampleSheet({
      name: "名",
      tags: "印",
      memo: "[友#aB3xY9] [外](https://example.com/)",
    }),
    image: "",
    isAuthor: false,
    isPast: false,
  };
  document.body.innerHTML = '<div id="app"></div><script type="application/json" id="opening"></script>';
  document.getElementById("opening")!.textContent = JSON.stringify(opening);
  showSavedPage({ page: ViewPage });

  const links = [...document.querySelectorAll<HTMLAnchorElement>("#app a")];
  const opens = links.map((link) => [
    link.textContent,
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })),
  ]);
  expect(Object.fromEntries(opens)).toEqual({
    tsuduri: false,
    見本のゲーム: false,
    印: false,
    友: false,
    外: true,
    ページの先頭へ: true,
  });
});
