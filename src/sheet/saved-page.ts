import { createApp } from "vue";
import type { Component } from "vue";
import "../components/dark-mode";
import "../style.css";
import type { ViewOpening } from "./api";
import "./saved-page.css";

/**
 * HTML に書き入れてある中身を、サイトにつながない閲覧画面で出す。サイトの中へのリンクは押しても開かない。
 * page は閲覧画面の部品、gameData は page に渡すゲームのデータ
 */
export function showSavedPage({ page, gameData }: { page: Component; gameData?: object }) {
  const opening = JSON.parse(document.getElementById("opening")!.textContent) as ViewOpening;
  createApp(page, { ...gameData, opening }).mount("#app");
  document.addEventListener("click", (event) => {
    const link = (event.target as Element).closest('a:is([href^="/"], [href^="./"])');
    if (link) event.preventDefault();
  });
}
