import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveFile } from "../../src/common/files";
import OutputWindow from "../../src/sheet/OutputWindow.vue";
import { sampleGame, sampleOutput, sampleSheet } from "../sample-game/game";
import { textsIn } from "../texts";
import { filesInZip } from "../zip-files";

vi.mock("../../src/common/files", async (load) => ({ ...(await load()), saveFile: vi.fn() }));

let requests: string[];
let answer: (url: string) => Response;
let copied: string[];
beforeEach(() => {
  requests = [];
  copied = [];
  answer = (url) => new Response(`${url} の中身`);
  vi.mocked(saveFile).mockClear();
  vi.spyOn(window, "alert").mockReturnValue();
  vi.spyOn(window, "fetch").mockImplementation(async (url) => {
    requests.push(String(url));
    return answer(String(url));
  });
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: async (text: string) => void copied.push(text) },
  });
});

function open({ search = "", image = "", name = "**名**/前", epithet = "" } = {}) {
  const page = mount(OutputWindow, {
    props: {
      ...sampleGame,
      id: "aB3xY9",
      search,
      title: "題/名",
      output: sampleOutput,
      content: sampleSheet({ name, epithet, speed: 5, memo: "メモ" }),
      image,
    },
  });
  return {
    page,
    async press(name: string) {
      await page.findAll("li button").find((button) => button.text().startsWith(name))!.trigger("click");
      await flushPromises();
    },
  };
}

/** ファイルとして保存したものの、名前と中身 */
const saved = () => vi.mocked(saveFile).mock.calls;

it("ゆとシートと同じ形式を並べる", () => {
  const { page } = open();
  expect(textsIn(page, "li")).toEqual([
    "ユドナリウム用コマデータ(zip形式ファイル)",
    "ココフォリア用コマデータ(クリップボードへコピー)",
    "テキスト形式",
    "JSON形式",
    "HTML形式",
    "ZIP形式（上記全部入り）",
  ]);
});

it.each([
  { name: "**名**/前", tag: "[**名**/前#aB3xY9]" },
  { name: "", tag: "[“__二つ名__”#aB3xY9]" },
])("名前が「$name」のシート内リンク用タグは「$tag」", ({ name, tag }) => {
  const { page } = open({ name, epithet: "__二つ名__" });
  expect(page.get<HTMLInputElement>("label input").element.value).toBe(tag);
});

it("JSON と HTML は、見ている版の出力の API が返すものを保存する", () => {
  const search = "?log=2027-01-15-17-00-00";
  const links = open({ search }).page.findAll("li a");
  expect(links.map((link) => [link.attributes("href"), link.attributes("download")])).toEqual([
    [`/api/sample/aB3xY9/json${search}`, "題_名.json"],
    [`/api/sample/aB3xY9/html${search}`, "題_名.html"],
  ]);
});

it("テキスト形式をファイルに保存する", async () => {
  await open().press("テキスト形式");
  expect(saved()).toEqual([["題_名.txt", "**名**/前\nメモ"]]);
});

describe("ココフォリアのコマ", () => {
  it("見ている版のアドレスと行動順と、使っていない変数も付けて、クリップボードに入れて知らせる", async () => {
    await open({ search: "?log=2027-01-15-17-00-00" }).press("ココフォリア");
    expect(copied).toHaveLength(1);
    expect(JSON.parse(copied[0]!).data).toMatchObject({
      name: "名/前",
      externalUrl: `${location.origin}/sample/aB3xY9?log=2027-01-15-17-00-00`,
      initiative: 5,
      params: [{ label: "体", value: "3" }, { label: "速さ", value: "5" }],
    });
    expect(window.alert).toHaveBeenCalledExactlyOnceWith(
      "クリップボードにコピーしました。ココフォリアにペーストすることでデータを取り込めます",
    );
  });

  it("クリップボードに入れられない時は、写すための欄を出す", async () => {
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    const { page, press } = open();
    expect(page.find("textarea").exists()).toBe(false);
    await press("ココフォリア");
    expect(JSON.parse(page.get("textarea").element.value).kind).toBe("character");
    expect(window.alert).not.toHaveBeenCalled();
  });
});

/** ZIP の中のファイルの名前から引く、ファイルの中身 */
const filesOf = async (zip: Blob) => filesInZip(new Uint8Array(await zip.arrayBuffer()));

it.each([
  { names: {}, name: "名_前" },
  { names: { name: "", epithet: "__二つ名__" }, name: "二つ名" },
])("ユドナリウムのコマは、画像とゲームのダイスボットも入れて「$name」の名前で保存する", async ({ names, name }) => {
  answer = () => new Response("画像", { headers: { "content-type": "image/png" } });
  await open({ image: "/api/images/x", ...names }).press("ユドナリウム");
  await vi.waitUntil(() => saved().length > 0);
  const [[fileName, zip]] = saved() as [[string, Blob]];
  expect(requests).toEqual(["/api/images/x"]);
  expect(fileName).toBe(`udonarium_data_${name}.zip`);
  const files = await filesOf(zip);
  expect(Object.keys(files)).toEqual([`${name}/image.png`, `${name}/${name}.xml`]);
  expect(new TextDecoder().decode(files[`${name}/${name}.xml`])).toContain('dicebot="SampleDice"');
});

it("ZIP 形式には、テキスト形式のほかの全部を入れる", async () => {
  await open().press("ZIP");
  await vi.waitUntil(() => saved().length > 0);
  const [[name, zip]] = saved() as [[string, Blob]];
  expect(name).toBe("題_名.zip");
  expect(Object.keys(await filesOf(zip))).toEqual([
    "題_名.html",
    "題_名.json",
    "題_名_チャットパレット.txt",
    "題_名_udonarium.zip",
    "題_名_ccfolia.txt",
  ]);
});

it("データを受け取れない時は、理由を知らせて、何も保存しない", async () => {
  answer = () => Response.json({ message: "閲覧できません。" }, { status: 403 });
  await open().press("ZIP");
  expect(window.alert).toHaveBeenCalledExactlyOnceWith("出力できませんでした。閲覧できません。");
  expect(saved()).toEqual([]);
});
