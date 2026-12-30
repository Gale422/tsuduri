import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { asksOnLeaving } from "../../editing";
import { sentSheetOf } from "../../requests";
import { sampleSheet } from "../../sample-game/game";
import { openPage } from "./page";
import type { Page } from "./page";

const savedSheet = (image = "") =>
  ({
    id: "aB3xY9",
    content: sampleSheet({ name: "保存した名" }),
    visibility: { secrecy: "all", listing: "" },
    image,
  }) as const;

/** 送った要求 */
let requests: { method: string; path: string; sheet: ReturnType<typeof sentSheetOf> }[];
/** 送った要求に返す返事を作る */
let answer: () => Promise<Response>;

beforeEach(() => {
  history.replaceState(null, "", "/sample/new");
  vi.spyOn(window, "alert").mockReturnValue();
  requests = [];
  answer = async () => new Response(null, { status: 204 });
  vi.spyOn(window, "fetch").mockImplementation((path, options) => {
    requests.push({
      method: options!.method!,
      path: path as string,
      sheet: sentSheetOf(options),
    });
    return answer();
  });
});

const stateOf = ({ page }: Page) => page.find(".state").text();

/** Ctrl+S を押す */
const pressKeys = (repeat = false) =>
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "s", ctrlKey: true, repeat }));

const refusal = "キャラクター名か二つ名のいずれかを入力してください。";

it.each([
  { name: "", epithet: "", alerts: [[refusal]], count: 0 },
  { name: "名", epithet: "", alerts: [], count: 1 },
  { name: "", epithet: "夜", alerts: [], count: 1 },
])(
  "キャラクター名「$name」と二つ名「$epithet」の時の断りは $alerts",
  async ({ name, epithet, alerts, count }) => {
    const { save, write } = openPage();
    await write("キャラクター名", name);
    await write("二つ名", epithet);
    await save();
    expect(vi.mocked(window.alert).mock.calls).toEqual(alerts);
    expect(requests).toHaveLength(count);
  },
);

describe("新しいシートの保存", () => {
  it("書いた中身と閲覧可否設定を、開いた時に受け取った ID のシートに送る", async () => {
    const { choose, save, write } = openPage();
    await write("キャラクター名", "名");
    await choose("一覧への表示", "一覧には非表示");
    await save();
    expect(requests).toEqual([
      {
        method: "PUT",
        path: "/api/sample/zZ9yX8",
        sheet: {
          content: sampleSheet({ name: "名" }),
          visibility: { secrecy: "", listing: "" },
          image: "",
        },
      },
    ]);
  });

  it("入力画面に残って、アドレスを保存したシートのものに替える", async () => {
    const { page, save, values, write } = openPage();
    await write("キャラクター名", "名");
    await save();
    expect(location.pathname).toBe("/sample/zZ9yX8/edit");
    expect(values("キャラクター名")).toEqual(["名"]);
    const unitTab = '[role="tabpanel"][aria-label="ユニット(コマ)設定"]';
    expect(page.find(`${unitTab} #deletion`).exists()).toBe(true);
  });

  it("保存できなければ、新しいシートのまま同じ ID に送り直せる", async () => {
    const { save, write } = openPage();
    await write("キャラクター名", "名");
    answer = async () => Promise.reject(new TypeError("Failed to fetch"));
    await save();
    expect(location.pathname).toBe("/sample/new");
    answer = async () => new Response(null, { status: 204 });
    await save();
    expect(requests.map(({ path }) => path)).toEqual(Array(2).fill("/api/sample/zZ9yX8"));
    expect(location.pathname).toBe("/sample/zZ9yX8/edit");
  });
});

it("保存を始めた後に書き換えると、始めた時の中身を送って、「未保存」のままにする", async () => {
  const page = openPage();
  await page.write("キャラクター名", "名");
  await page.press("保存");
  await page.write("キャラクター名", "");
  await vi.waitUntil(() => requests.length > 0);
  await flushPromises();
  expect(requests).toMatchObject([{ sheet: { content: { name: "名" } } }]);
  expect(stateOf(page)).toBe("未保存");
});

it("タグは、全角と空白をそろえて送る", async () => {
  const { save, write } = openPage();
  await write("キャラクター名", "名");
  await write("タグ", "Ａ１　 友");
  await save();
  expect(requests).toMatchObject([{ sheet: { content: { tags: "A1 友" } } }]);
});

it("誤りの色の欄があっても保存する", async () => {
  const { field, save, write } = openPage(savedSheet());
  await write("発言者色", "青");
  expect(field("発言者色").attributes("aria-invalid")).toBe("true");
  await save();
  expect(requests).toMatchObject([{ sheet: { content: { unit: { color: "青" } } } }]);
  expect(window.alert).not.toHaveBeenCalled();
});

describe("保存したシートの入力画面", () => {
  it("保存した中身と閲覧可否設定を出す", () => {
    const { page, values } = openPage(savedSheet());
    expect(values("キャラクター名")).toEqual(["保存した名"]);
    expect(values("一覧への表示")).toEqual([""]);
    expect(page.get("select").element.value).toBe("all");
  });

  it("書き換えた中身を、そのシートに送る", async () => {
    const { save, write } = openPage(savedSheet());
    await write("ふりがな", "な");
    await save();
    const { content, visibility } = savedSheet();
    expect(requests).toEqual([
      {
        method: "PUT",
        path: "/api/sample/aB3xY9",
        sheet: { content: { ...content, kana: "な" }, visibility },
      },
    ]);
  });

  it("過去の版から編集して保存すると、アドレスを最新の版のものに替える", async () => {
    history.replaceState(null, "", "/sample/aB3xY9/edit?log=2026-12-23-21-53-09");
    await openPage(savedSheet()).save();
    expect(location.pathname + location.search).toBe("/sample/aB3xY9/edit");
  });
});

describe("保存の状態", () => {
  it("書き換えると「未保存」、送る間は「保存中...」、済むと「保存完了」", async () => {
    const page = openPage(savedSheet());
    expect(page.page.find(".state").exists()).toBe(false);
    await page.write("ふりがな", "な");
    expect(stateOf(page)).toBe("未保存");
    await page.press("保存");
    expect(stateOf(page)).toBe("保存中...");
    await page.untilSaved();
    expect(stateOf(page)).toBe("保存完了");
  });

  it("保存していない変更がある間と、送っている間だけ、画面を離れる時に確認を出す", async () => {
    const { press, untilSaved, write } = openPage(savedSheet());
    expect(asksOnLeaving()).toBe(false);
    await write("ふりがな", "な");
    expect(asksOnLeaving()).toBe(true);
    await press("保存");
    expect(asksOnLeaving()).toBe(true);
    await untilSaved();
    expect(asksOnLeaving()).toBe(false);
  });

  it("離れた時に値が決まる欄に書いている途中の Ctrl+S でも、書いた値を送って「保存完了」になる", async () => {
    const page = openPage(savedSheet());
    const { element } = page.field("速さ");
    element.focus();
    element.value = "3";
    // ブラウザは、書き換えた欄を離れる時に change を起こす
    element.addEventListener("blur", () => element.dispatchEvent(new Event("change")));
    pressKeys();
    await vi.waitUntil(() => requests.length > 0);
    await page.untilSaved();
    expect(requests).toMatchObject([{ sheet: { content: { speed: 3 } } }]);
    expect(stateOf(page)).toBe("保存完了");
  });

  it("閲覧可否設定を変えても「未保存」になる", async () => {
    const page = openPage(savedSheet());
    await page.choose("一覧への表示", "一覧に表示");
    expect(stateOf(page)).toBe("未保存");
  });

  it("Ctrl+S を押し続けても、要求は 1 つだけ送る", async () => {
    const { untilSaved } = openPage(savedSheet());
    for (const repeat of [false, true, true]) {
      pressKeys(repeat);
      await flushPromises();
      await untilSaved();
    }
    expect(requests).toHaveLength(1);
  });

  it("送る間にもう一度保存しても、要求は 1 つだけ送る", async () => {
    const { press, save } = openPage(savedSheet());
    await press("保存");
    await save();
    expect(requests).toHaveLength(1);
  });

  it.each([
    {
      title: "サーバーが理由を返した",
      failure: async () => new Response("編集権限がありません。", { status: 403 }),
      expected: "編集権限がありません。",
    },
    {
      title: "サーバーが理由のないエラーを返した",
      failure: async () =>
        new Response("<p>error</p>", { status: 503, headers: { "content-type": "text/html" } }),
      expected: "サーバーがエラーを返しました（503）。",
    },
    {
      title: "通信に失敗した",
      failure: async () => Promise.reject(new TypeError("Failed to fetch")),
      expected: "通信に失敗しました。",
    },
  ])("$title 時は、「$expected」と知らせて「未保存」に戻す", async ({ failure, expected }) => {
    const page = openPage(savedSheet());
    answer = failure;
    await page.save();
    expect(window.alert).toHaveBeenCalledExactlyOnceWith(expected);
    expect(stateOf(page)).toBe("未保存");
    answer = async () => new Response(null, { status: 204 });
    await page.save();
    expect(stateOf(page)).toBe("保存完了");
  });
});

describe("画像の保存", () => {
  const picture = "data:image/webp;base64,AQID";
  /** 画像の入力欄の代わりに、付けた画像を url にする */
  const attach = ({ page }: Page, url: string) =>
    page.getComponent({ name: "ImageBox" }).setValue(url);
  const sentImages = () => requests.map(({ sheet }) => sheet.image);

  it("変えた時だけ送る", async () => {
    const page = openPage(savedSheet("/api/images/x"));
    await page.save();
    for (const url of [picture, ""]) {
      await attach(page, url);
      expect(stateOf(page)).toBe("未保存");
      await page.save();
      await page.save();
    }
    expect(sentImages()).toEqual([undefined, picture, undefined, "", undefined]);
  });

  it.each([
    { title: "そのまま", image: picture },
    { title: "外して", image: "" },
  ])("送った画像が保存できたか分からない時は、$title 保存しても送る", async ({ image }) => {
    const page = openPage(savedSheet());
    await attach(page, picture);
    answer = async () => Promise.reject(new TypeError("通信の失敗"));
    await page.save();
    answer = async () => new Response(null, { status: 204 });
    await attach(page, image);
    await page.save();
    await page.save();
    expect(sentImages()).toEqual([picture, image, undefined]);
  });
});
