import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ViewOpening } from "../../src/sheet/api";
import { sampleSheet } from "../sample-game/game";
import type { SampleContent } from "../sample-game/game";
import ViewPage from "../sample-game/ViewPage.vue";
import { headerItems, textsIn, withoutSpaces } from "../texts";

/** 新しいシートを content で書き換えて、閲覧画面で開く。isSavedFile なら、HTML 形式で保存したファイルとして開く */
function open(
  content: Partial<SampleContent> = {},
  opening: Partial<ViewOpening<SampleContent>> = {},
  isSavedFile = false,
) {
  const page = mount(ViewPage, {
    attachTo: document.body,
    props: {
      id: isSavedFile ? undefined : "aB3xY9",
      opening: {
        playerName: "遊ぶ人",
        secrecy: "",
        version: { savedAt: 1_800_000_000, name: "" },
        content: sampleSheet(content),
        image: "",
        isAuthor: false,
        isPast: false,
        ...opening,
      },
    },
  });
  return {
    page,
    /** 当てはまる要素の、空白を除いた文字 */
    texts: (selector: string) => textsIn(page, selector),
    links: (selector: string) =>
      page.findAll(selector).map((link) => [link.text(), link.attributes("href")]),
  };
}

const log = "log=2027-01-15-17-00-00";

it("二つ名と名前とふりがなの書式を変換して、日時とプレイヤー名と、書いた文字のままのタグと、権利表記を出す", () => {
  const names = { epithet: "**紅**の", name: "名__前__", kana: "な", tags: "**友** A&B" };
  const { page, texts, links } = open(names);
  expect(texts("h1")).toEqual(["“紅の”名前な"]);
  expect(page.get("h1 rt").text()).toBe("な");
  expect(page.find("h1 strong").text()).toBe("紅");
  expect(page.find("h1 u").text()).toBe("前");
  expect(texts(".title p")).toEqual(["2027-01-1517:00", "プレイヤー：遊ぶ人"]);
  expect(links(".tags a")).toEqual([
    ["**友**", `/sample/?tag=${encodeURIComponent("**友**")}`],
    ["A&B", "/sample/?tag=A%26B"],
  ]);
  expect(texts("footer p")).toEqual(["(C)見本"]);
});

describe("ツールバーと知らせ", () => {
  const past = "2027-01-1517:00時点の過去ログ(バックアップ)データです。";
  const restricted = "閲覧が制限されているデータです。";
  const warning = "あなた以外には一部または全てのデータが伏せられます。（⇒確認）";
  it.each([
    {
      title: "ほかの人が見せるシート",
      opening: {},
      header: ["名前", "パレット", "出力", "過去ログ"],
      notices: [],
    },
    {
      title: "ほかの人が見せるシートの過去の版",
      opening: { isPast: true },
      header: ["名前【2027-01-1517:00】", "出力", "過去ログ"],
      notices: [past],
    },
    {
      title: "ほかの人が数値だけ秘匿したシート",
      opening: { secrecy: "battle" },
      header: ["名前"],
      notices: [restricted],
    },
    {
      title: "ほかの人が全て秘匿したシート",
      opening: { secrecy: "all", version: undefined },
      header: ["非公開データ"],
      notices: [restricted],
    },
    {
      title: "ほかの人が全て秘匿したシートの過去の版",
      opening: { secrecy: "all", version: undefined, isPast: true },
      header: ["非公開データ"],
      notices: [restricted],
    },
    {
      title: "作者が見せるシート",
      opening: { isAuthor: true },
      header: ["名前", "編集 /sample/aB3xY9/edit", "パレット", "出力", "過去ログ"],
      notices: [],
    },
    {
      title: "作者が秘匿したシートの、名前を付けた過去の版",
      opening: {
        isAuthor: true,
        secrecy: "all",
        isPast: true,
        version: { savedAt: 1_800_000_000, name: "節目" },
      },
      header: ["名前【節目】", `復元 /sample/aB3xY9/edit?${log}`, "出力", "過去ログ"],
      notices: [`${restricted}${warning}`, `節目${past}`],
    },
  ] as const)("$title を開くと、題名とツールバーは $header", ({ opening, header, notices }) => {
    const { page, texts } = open({ name: "名__前__" }, opening);
    const [name, ...tools] = header;
    expect(headerItems(page)).toEqual([
      "tsuduri /",
      "見本のゲーム /sample/",
      name,
      "ログイン /login?game=sample",
      "ダークモード",
      ...tools,
    ]);
    expect(texts("aside")).toEqual(notices);
  });

  it.each([
    { title: "ほかの人", isAuthor: false, notices: [restricted] },
    { title: "作者", isAuthor: true, notices: [] },
  ])("$title が保存した、秘匿したシートの HTML で知らせるのは $notices", ({ isAuthor, notices }) => {
    const { texts } = open({}, { isAuthor, secrecy: "battle" }, true);
    expect(texts("aside")).toEqual(notices);
  });
});

it("ヘッダーの題名を押すと、画面のいちばん上へ戻る", async () => {
  const scroll = vi.spyOn(window, "scrollTo").mockReturnValue();
  const { page } = open({ epithet: "二つ名" });
  await page.get(".site-header button.crumb").trigger("click");
  expect(scroll).toHaveBeenCalledExactlyOnceWith(0, 0);
});

it("「⇒確認」は、ほかの人からの見え方で同じ版を開く", () => {
  const { links } = open({}, { isAuthor: true, secrecy: "all", isPast: true });
  expect(links("aside a")).toEqual([["⇒確認", `?${log}&check-view=1`]]);
});

it.each([
  { secrecy: "", isAuthor: false, shown: ["名", "3", "メモの文"] },
  { secrecy: "battle", isAuthor: false, shown: ["名", "メモの文"] },
  { secrecy: "all", isAuthor: false, shown: [] },
  { secrecy: "all", isAuthor: true, shown: ["名", "3", "メモの文"] },
] as const)("「$secrecy」のシートで、作者かが $isAuthor の人に伏せずに出す値は $shown", ({ secrecy, isAuthor, shown }) => {
  const { page, texts } = open(
    { name: "名", speed: 3, memo: "メモの文" },
    { secrecy, isAuthor },
  );
  const text = texts("main")[0]!;
  expect(["名", "3", "メモの文"].filter((value) => text.replace(/\d+-.*?:\d+/, "").includes(value))).toEqual(shown);
  expect(page.findAll('main [aria-label="非公開"]')).toHaveLength(3 - shown.length);
});

it.each([
  { memo: "# **姿**\n- 長い髪", heading: "姿", body: "長い髪" },
  { memo: "- 長い髪", heading: "メモ", body: "長い髪" },
])("メモが「$memo」の時の、セクションの見出しは「$heading」", ({ memo, heading, body }) => {
  const { texts } = open({ memo });
  expect([texts("#memo h2"), texts("#memo li")]).toEqual([[heading], [body]]);
});

it("パレットの窓に、コマの設定に従ったチャットパレットの文を出す", () => {
  const unit = { ...sampleSheet().unit, palette: "|力《ちから》+{速さ}", plainText: true };
  const { page, texts } = open({ speed: 4, unit });
  const field = page.get<HTMLTextAreaElement>('[aria-label="チャットパレット"]');
  expect(texts("[popover]:has(textarea) h2")).toEqual(["チャットパレット"]);
  expect(field.element.value).toBe("力(ちから)+{速さ}\n\n//速さ=4");
});

describe("過去ログ", () => {
  const versions = [
    { savedAt: 1_700_000_000, name: "" },
    { savedAt: 1_750_000_000, name: "節目" },
    { savedAt: 1_800_000_000, name: "" },
  ];
  let answer: Response;
  let requests: unknown[][];

  beforeEach(() => {
    answer = Response.json(versions);
    requests = [];
    vi.spyOn(window, "alert").mockReturnValue();
    vi.spyOn(window, "fetch").mockImplementation(async (path, options) => {
      requests.push([options!.method, path, options!.body]);
      return answer;
    });
  });

  const openWindow = async ({ page }: ReturnType<typeof open>) => {
    const logs = page.findAll("[popover]").find((each) => each.text().startsWith("過去ログ"))!;
    await logs.trigger("beforetoggle", { newState: "open" });
    await flushPromises();
    return logs;
  };

  it("窓を開く時に版を受け取って、新しい順に並べ、見ている版に印を付ける", async () => {
    const opened = open({}, { version: versions[1]!, isPast: true });
    expect(requests).toEqual([]);
    const logs = await openWindow(opened);
    expect(requests).toEqual([["GET", "/api/sample/aB3xY9/versions", undefined]]);
    expect(
      logs.findAll("li a").map((link) => [
        withoutSpaces(link.text()),
        link.attributes("href"),
        link.attributes("aria-current"),
      ]),
    ).toEqual([
      ["最新:2027-01-1517:00", "/sample/aB3xY9", "false"],
      ["節目2025-06-1600:06", "/sample/aB3xY9?log=2025-06-16-00-06-40", "page"],
      ["2023-11-1507:13", "/sample/aB3xY9?log=2023-11-15-07-13-20", "false"],
    ]);
  });

  it("版を受け取れない時は、理由を知らせる", async () => {
    answer = new Response("閲覧できません。", { status: 403 });
    await openWindow(open());
    expect(window.alert).toHaveBeenCalledExactlyOnceWith("閲覧できません。");
  });

  it("命名の欄は、作者だけに出す", () => {
    expect(open().page.find("[popover] form").exists()).toBe(false);
  });

  it.each([
    { name: "", summary: "閲覧中のログに名前をつける" },
    { name: "節目", summary: "閲覧中のログの名前をつけなおす" },
  ])("「$name」の版を見ている作者は、「$summary」で名前を送れる", async ({ name, summary }) => {
    const version = { savedAt: 1_750_000_000, name };
    const { page, texts } = open({}, { isAuthor: true, version });
    expect(texts("[popover] summary")).toEqual([summary]);
    const field = page.get<HTMLInputElement>('[aria-label="ログの名前"]');
    expect(field.element.value).toBe(name);
    await field.setValue("新しい名");
    answer = new Response("編集権限がありません。", { status: 403 });
    await page.get("[popover] form").trigger("submit");
    await flushPromises();
    expect(requests).toEqual([
      [
        "PUT",
        "/api/sample/aB3xY9/versions?log=2025-06-16-00-06-40",
        JSON.stringify({ name: "新しい名" }),
      ],
    ]);
    expect(window.alert).toHaveBeenCalledExactlyOnceWith("編集権限がありません。");
  });
});
