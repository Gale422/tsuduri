import { flushPromises, mount } from "@vue/test-utils";
import { vi } from "vitest";
import { nextTick } from "vue";
import type { Component } from "vue";

/** 画面を開く。欄は、id が section のセクションの中の項目名で探す */
export function openForm(component: Component, props: Record<string, unknown> = {}) {
  const page = mount(component, { attachTo: document.body, props });
  const sectionOf = (section: string) => page.get(`[id="${section}"]`);
  const field = (section: string, label: string) =>
    sectionOf(section)
      .findAll("label")
      .find((each) => each.get(".caption").text() === label)!
      .get("input");
  return {
    page,
    sectionOf,
    field,
    /** 項目名から引いた文字を欄に書く */
    async write(section: string, values: Record<string, string>) {
      for (const [label, text] of Object.entries(values)) await field(section, label).setValue(text);
    },
    /** 送れる中身ならフォームを送って、済むまで待つ。送れる中身だったかを返す */
    async submit(section: string) {
      const form = sectionOf(section).get<HTMLFormElement>("form");
      const button = form.get<HTMLButtonElement>('button[type="submit"]');
      if (!form.element.checkValidity()) return false;
      button.element.click();
      await nextTick();
      // 済んだ後に、欄ごと作り直されて消えるボタンもある
      const isDone = () => !button.element.disabled || !button.element.isConnected;
      await vi.waitUntil(isDone, { interval: 1, timeout: 10_000 });
      await flushPromises();
      return true;
    },
    /** セクションに出ている、断られた理由。なければ undefined */
    problem: (section: string) =>
      sectionOf(section)
        .findAll('[role="alert"]')
        .map((alert) => alert.text())
        .at(0),
  };
}
