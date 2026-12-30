import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { copySheet, startNewSheet } from "../../../src/sheet/edit-opening";
import { sentSheetOf } from "../../requests";
import { sampleSheet } from "../../sample-game/game";
import { openPage } from "./page";
import type { Page } from "./page";

const original = {
  playerName: "ほかの人",
  content: sampleSheet({ name: "元の名", memo: "元のメモ" }),
  visibility: { secrecy: "all", listing: "" },
  image: "/api/images/x",
};
const picture = "data:image/webp;base64,AQID";

/** 新しいシートに渡す ID。渡すたびに次へ進む */
let ids: string[];
/** 送った保存の要求の、先とシート */
let sent: { path: string; sheet: ReturnType<typeof sentSheetOf> }[];
let saves: boolean;

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "/sample/new");
  vi.spyOn(window, "alert").mockReturnValue();
  ids = ["aaaaaa", "bbbbbb", "cccccc"];
  sent = [];
  saves = true;
  const answers: Record<string, () => Response> = {
    "/api/sample/new": () => Response.json({ id: ids.shift(), playerName: "遊ぶ人" }),
    "/api/sample/aB3xY9": () => Response.json(original),
    "/api/sample/aB3xY9?log=2026-12-23-21-53-09": () => Response.json({ ...original, image: "" }),
    "/api/images/x": () =>
      new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/webp" } }),
  };
  vi.spyOn(window, "fetch").mockImplementation(async (path, options) => {
    if (options?.method !== "PUT") return answers[path as string]!();
    sent.push({ path: path as string, sheet: sentSheetOf(options) });
    if (!saves) throw new TypeError("通信の失敗");
    return new Response(null, { status: 204 });
  });
});

const imagesIn = ({ page }: Page) =>
  page.findAll("#image img").map((image) => image.attributes("src"));

describe("複製", () => {
  it.each([
    {
      search: "",
      notice: "「元の名」をコピーして新規作成します。（まだ保存はされていません）",
      links: ["/sample/aB3xY9"],
      image: picture,
    },
    {
      search: "?log=2026-12-23-21-53-09",
      notice:
        "「元の名」の2026-12-2321:53時点のバックアップデータをコピーして新規作成します。（まだ保存はされていません）",
      links: ["/sample/aB3xY9", "/sample/aB3xY9?log=2026-12-23-21-53-09"],
      image: "",
    },
  ])("「$search」の版を写した新しいシートを、別の ID に保存する", async ({ search, notice, links, image }) => {
    const { page, save, texts, values } = openPage(await copySheet("sample", "aB3xY9", search));
    expect(values("キャラクター名")).toEqual(["元の名"]);
    expect(texts("#name .player")).toEqual(["遊ぶ人"]);
    expect(texts(".banner")).toEqual([notice]);
    expect(page.findAll(".banner a").map((link) => link.attributes("href"))).toEqual(links);
    expect(page.text()).not.toContain("最新のメモ");
    expect(sent).toEqual([]);

    await save();
    const { content, visibility } = original;
    expect(sent).toEqual([{ path: "/api/sample/aaaaaa", sheet: { content, visibility, image } }]);
    expect(location.pathname).toBe("/sample/aaaaaa/edit");
    expect(page.find(".banner").exists()).toBe(false);
  });

  it("保存したシートのメニューから、開いている版の複製を新しい窓で開く", async () => {
    const opened = vi.spyOn(window, "open").mockReturnValue(null);
    for (const search of ["", "?log=2026-12-23-21-53-09"]) {
      history.replaceState(null, "", `/sample/aB3xY9/edit${search}`);
      await openPage({ id: "aB3xY9" }).press("複製");
      expect(opened.mock.lastCall).toEqual([`/sample/aB3xY9/copy${search}`]);
    }
  });
});

describe("下書き", () => {
  /** 新規作成を開く。下書きが残っていれば、復元するかの問いに restores と答える */
  async function openNew(restores = false) {
    const asked = vi.spyOn(window, "confirm").mockReset().mockReturnValue(restores);
    const page = openPage(await startNewSheet("sample"));
    return { page, asked: asked.mock.calls.length > 0 };
  }

  const starters = {
    新規作成: async () => (await openNew()).page,
    複製: async () => openPage(await copySheet("sample", "aB3xY9", "")),
  };

  it.each([
    { starter: "新規作成", images: [] },
    { starter: "複製", images: [picture] },
  ] as const)("$starter から書いて閉じると、次の新規作成で同じ ID のシートに復元できる", async ({ starter, images }) => {
    const left = await starters[starter]();
    await left.write("キャラクター名", "書きかけの名");
    await left.choose("一覧への表示", "一覧には非表示");
    left.page.unmount();

    const { page, asked } = await openNew(true);
    expect(asked).toBe(true);
    expect(page.values("キャラクター名")).toEqual(["書きかけの名"]);
    expect(page.values("一覧への表示")).toEqual([""]);
    expect(imagesIn(page)).toEqual(images);
    expect(page.texts(".banner")).toEqual(["入力途中の新規シートを復元しました。"]);
    await page.save();
    expect(sent.map(({ path }) => path)).toEqual(["/api/sample/aaaaaa"]);
    expect((await openNew()).asked).toBe(false);
  });

  it("復元しなければ、下書きを消して初めから書く", async () => {
    await (await openNew()).page.write("キャラクター名", "書きかけの名");
    const { page, asked } = await openNew();
    expect(asked).toBe(true);
    expect(page.values("キャラクター名")).toEqual([""]);
    expect((await openNew()).asked).toBe(false);
  });

  it("裏のタブで開いた時は、手前に出てから尋ねる", async () => {
    await (await openNew()).page.write("キャラクター名", "書きかけの名");
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    const asked = vi.spyOn(window, "confirm").mockReset().mockReturnValue(true);
    const opening = startNewSheet("sample");
    await flushPromises();
    expect(asked).not.toHaveBeenCalled();
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(openPage(await opening).values("キャラクター名")).toEqual(["書きかけの名"]);
  });

  it("保存に失敗した間は残って、後で同じシートを保存すると消える", async () => {
    const { page } = await openNew();
    await page.write("キャラクター名", "書きかけの名");
    saves = false;
    await page.save();
    expect((await openNew(true)).asked).toBe(true);
    saves = true;
    await openPage({ id: "aaaaaa", content: original.content }).save();
    expect((await openNew()).asked).toBe(false);
  });

  it("ほかのシートを保存しても変わらない", async () => {
    await (await openNew()).page.write("キャラクター名", "書きかけの名");
    await (await starters.複製()).save();
    const saved = openPage({ id: "aB3xY9" });
    await saved.write("キャラクター名", "保存したシートの名");
    await saved.save();
    expect((await openNew(true)).page.values("キャラクター名")).toEqual(["書きかけの名"]);
  });
});
