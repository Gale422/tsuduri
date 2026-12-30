import { flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sheetJsonOf } from "../../../src/sheet/output";
import { sentSheetOf } from "../../requests";
import { sampleOutput, sampleSheet } from "../../sample-game/game";
import { openPage } from "./page";
import type { Page } from "./page";

const opened = sampleSheet({ name: "開いた名", speed: 5, memo: "開いたメモ" });
const latest = sampleSheet({ name: "最新の名", speed: 7, memo: "最新のメモの文" });
const visibility = { secrecy: "all", listing: "" } as const;
const saved = { id: "aB3xY9", content: latest, visibility, image: "/api/images/x" };

const json = JSON.stringify(
  sheetJsonOf(sampleOutput, {
    game: "sample",
    playerName: "ほかの人",
    visibility: { secrecy: "", listing: "1" },
    content: opened,
  }),
);
const notASheet = "今開いているゲームのシートのデータではありません。";

/** 受け取る要求の先から引く、サーバーの返事 */
let answers: Record<string, () => Response>;
let copied: () => Promise<string>;
let sent: ReturnType<typeof sentSheetOf>[];

beforeEach(() => {
  answers = {
    "/api/sample/zZ9yX8/json": () => new Response(json),
    "/api/sample/zZ9yX8/json?log=2026-12-23-21-53-09": () => new Response(json),
    "/api/sample/aB3xY9": () => Response.json(saved),
  };
  copied = async () => json;
  sent = [];
  vi.spyOn(window, "fetch").mockImplementation(async (path, options) => {
    if (options?.method === "PUT") {
      sent.push(sentSheetOf(options));
      return new Response(null, { status: 204 });
    }
    return (answers[path as string] ?? (() => new Response("ありません。", { status: 404 })))();
  });
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { readText: () => copied() },
  });
});

const openers = {
  async URL({ field, press }: Page, text: string) {
    await field("このサイトのシートの URL").setValue(text);
    await press("開く", 0);
  },
  async ファイル({ field, page }: Page, text: string) {
    const files = [{ text: async () => text }];
    Object.defineProperty(field("出力の JSON のファイル").element, "files", { value: files });
    await page.findAll("dialog form")[1]!.trigger("submit");
  },
  async クリップボード({ press }: Page, text: string) {
    copied = async () => text;
    await press("開く", 2);
  },
};

/** 保存したシートの過去の版の入力画面で、opener の欄から text を開く */
async function load(opener: keyof typeof openers, text: string) {
  history.replaceState(null, "", "/sample/aB3xY9/edit?log=2026-12-20-00-00-00");
  const page = openPage(saved);
  await page.write("キャラクター名", "書いている途中の名");
  await page.press("ユニット(コマ)設定");
  await page.press("別のデータを開く");
  await openers[opener](page, text);
  await flushPromises();
  return page;
}

const sheetUrl = `${location.origin}/sample/zZ9yX8`;

it.each([
  { opener: "URL", text: sheetUrl, from: "URLから", links: ["/sample/zZ9yX8"] },
  { opener: "URL", text: `${sheetUrl}/edit`, from: "URLから", links: ["/sample/zZ9yX8"] },
  {
    opener: "URL",
    text: `${sheetUrl}?log=2026-12-23-21-53-09`,
    from: "URLから",
    links: ["/sample/zZ9yX8?log=2026-12-23-21-53-09"],
  },
  {
    opener: "URL",
    text: `${location.origin}/api/sample/zZ9yX8/json`,
    from: "URLから",
    links: ["/sample/zZ9yX8"],
  },
  { opener: "ファイル", text: json, from: "JSONのファイルから", links: [] },
  { opener: "クリップボード", text: sheetUrl, from: "URLから", links: ["/sample/zZ9yX8"] },
  { opener: "クリップボード", text: json, from: "クリップボードから", links: [] },
] as const)("$opener から「$text」の中身を、このシートの上に開く", async ({ opener, text, from, links }) => {
  const { page, save, texts, values } = await load(opener, text);
  expect(page.find("dialog").exists()).toBe(false);
  expect(values("キャラクター名")).toEqual(["開いた名"]);
  expect(page.get('[role="tab"][aria-selected="true"]').text()).toBe("キャラクターデータ");
  expect(texts(".banner")).toEqual([
    `${from}「開いた名」をこのシートの上に開きました。（まだ保存はされていません）`,
  ]);
  expect(page.findAll(".banner a").map((link) => link.attributes("href"))).toEqual(links);
  expect(texts(".state")).toEqual(["未保存"]);
  expect(location.pathname + location.search).toBe("/sample/aB3xY9/edit");

  await save();
  expect(sent).toEqual([{ content: opened, visibility }]);
  expect(page.find(".banner").exists()).toBe(false);
});

it.each([
  { opener: "URL", text: "https://example.com/sample/zZ9yX8", problem: notASheet },
  { opener: "URL", text: `${location.origin}/sample/`, problem: notASheet },
  { opener: "URL", text: `${location.origin}/sample/aaaaaa`, problem: "ありません。" },
  { opener: "ファイル", text: "名", problem: notASheet },
  { opener: "ファイル", text: "null", problem: notASheet },
  { opener: "クリップボード", text: json.replace("sample", "other"), problem: notASheet },
] as const)("$opener の「$text」は「$problem」と出して開かない", async ({ opener, text, problem }) => {
  const { page, press, texts, values } = await load(opener, text);
  expect(texts("dialog [role=alert]")).toEqual([problem]);
  expect(values("キャラクター名")).toEqual(["書いている途中の名"]);
  await press("キャンセル");
  expect(page.find("dialog").exists()).toBe(false);
});

it("クリップボードを読めない時は、理由を出す", async () => {
  const { press, texts } = openPage(saved);
  await press("別のデータを開く");
  copied = () => Promise.reject(new Error("denied"));
  await press("開く", 2);
  await flushPromises();
  expect(texts("dialog [role=alert]")).toEqual(["クリップボードを読み取れませんでした。"]);
});

it("名前のないシートは「無題」とする", async () => {
  const { texts } = await load("ファイル", json.replace("開いた名", ""));
  expect(texts(".banner")[0]).toContain("「無題」");
});

it.each([
  { memo: "開いたメモ", open: "true" },
  { memo: "", open: "false" },
])("「$memo」と書いてある大きなテキスト欄を開いて出すかは $open", async ({ memo, open }) => {
  const { page } = await load("ファイル", json.replace("開いたメモ", memo));
  expect(page.get("#memo h2 button").attributes("aria-expanded")).toBe(open);
});

describe("最新の版の値を写す処理", () => {
  const button = "最新のメモ";
  const isShown = ({ page }: Page) =>
    page.findAll("button").some((each) => each.text() === button);

  it("最新の版でない中身を編集している間だけ渡す", async () => {
    expect(isShown(openPage(saved))).toBe(false);
    const page = await load("ファイル", json);
    expect(isShown(page)).toBe(true);
    await page.save();
    expect(isShown(page)).toBe(false);
  });

  it("渡した欄だけを最新の版の値に替える", async () => {
    const { press, save } = await load("ファイル", json);
    await press(button);
    await flushPromises();
    await save();
    expect(sent).toEqual([{ content: { ...opened, memo: latest.memo }, visibility }]);
  });
});
