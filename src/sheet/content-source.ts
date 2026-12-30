import { editUrl, outputUrl, sheetUrl } from "../common/address";
import { japanTime } from "../common/date";
import { textIn } from "../common/entries";
import type { Entries } from "../common/entries";
import { readEntries } from "../common/reader";
import type { Field } from "../common/reader";
import { send } from "../common/request";
import type { CommonContent } from "./content";
import { savedAtOf } from "./versions";
import { titleNameOf } from "./view-title";

/** 編集を始めた中身が、そのシートの最新の版でない時に、中身の出どころを知らせる文。url があればリンクにする */
export type ContentSource = readonly { text: string; url?: string }[];

/** 受け取ったシートの中身と、その出どころ */
export interface LoadedContent<Content extends CommonContent> {
  content: Content;
  source: ContentSource;
}

const quotedNameOf = (content: CommonContent) => `「${titleNameOf(content) || "無題"}」`;

/** アドレスの「?」からの部分 search が指す過去の版の日時。版を指していなければ undefined */
function pastVersionIn(search: string): string | undefined {
  const savedAt = savedAtOf(new URLSearchParams(search).get("log") ?? "");
  return savedAt === undefined ? undefined : japanTime(savedAt);
}

/** アドレスの「?」からの部分 search が指す過去の版。版を指していなければ undefined */
export function pastVersionSource(search: string): ContentSource | undefined {
  const version = pastVersionIn(search);
  return version ? [{ text: `${version} 時点のバックアップデータから編集しています。` }] : undefined;
}

/** 新しいシートに写した中身 content の、元のシート。search は、写した版を指すアドレスの「?」からの部分 */
export function copySource(
  game: string,
  id: string,
  search: string,
  content: CommonContent,
): ContentSource {
  const version = pastVersionIn(search);
  return [
    { text: quotedNameOf(content), url: sheetUrl(game, id) },
    ...(version
      ? [
          { text: "の " },
          { text: version, url: sheetUrl(game, id, search) },
          { text: " 時点のバックアップデータ" },
        ]
      : []),
    { text: "をコピーして新規作成します。（まだ保存はされていません）" },
  ];
}

/** 下書き */
export const draftSource: ContentSource = [{ text: "入力途中の新規シートを復元しました。" }];

const unreadable = () => new Error("今開いているゲームのシートのデータではありません。");

function entriesIn(json: string): Entries {
  try {
    return Object(JSON.parse(json)) as Entries;
  } catch {
    throw unreadable();
  }
}

/**
 * 出力の JSON の文字から、game のシートの中身を readContent で読む。
 * from は「〜から」の形の、JSON を受け取った所。url は元のシートの閲覧画面のアドレス。
 * game のシートの JSON でなければ例外を投げる
 */
export function contentInJson<Content extends CommonContent>(
  json: string,
  game: string,
  readContent: Field<Content>,
  from: string,
  url?: string,
): LoadedContent<Content> {
  const entries = entriesIn(json);
  if (textIn(entries, "game") !== game) throw unreadable();
  const content = readEntries(readContent, entries);
  const source = [
    { text: from },
    { text: quotedNameOf(content), url },
    { text: "をこのシートの上に開きました。（まだ保存はされていません）" },
  ];
  return { content, source };
}

/**
 * このサイトの game のシートの画面か、出力の JSON の API の URL から、中身を受け取って readContent で読む。
 * ほかの URL の時と、受け取れなかった時は例外を投げる
 */
export async function contentAtUrl<Content extends CommonContent>(
  url: string,
  game: string,
  readContent: Field<Content>,
): Promise<LoadedContent<Content>> {
  const { origin, pathname, search } = new URL(url);
  const id = pathname
    .split("/")
    .find((part) =>
      [sheetUrl(game, part), editUrl(game, part), outputUrl(game, part, "json")].includes(pathname),
    );
  if (origin !== location.origin || !id) throw unreadable();
  const json = await (await send(outputUrl(game, id, "json", search))).text();
  return contentInJson(json, game, readContent, "URL から", sheetUrl(game, id, search));
}
