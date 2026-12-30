import { dataUrlOf } from "../common/data-url";
import { pageTitle } from "../common/page-title";
import type { ViewOpening, ViewRefusal } from "../sheet/api";
import { viewTitleOf } from "../sheet/view-title";
import { isFullyHidden, isListed } from "../sheet/visibility";
import type { Call } from "./call";
import { imageUrlOf } from "./image-routes";
import { findImage } from "./images";
import { shownSheetOf } from "./shown-sheet";
import type { ShownSheet } from "./shown-sheet";

type Site = Pick<Call, "env" | "url">;

const htmlHeaders = { "content-type": "text/html; charset=utf-8" };

/** 検索エンジンに載せない印の要素 */
const noindex = '<meta name="robots" content="noindex">';

/** アドレスを貼った先のサイトが読む項目 1 つの要素 */
const metaOf = (property: string, content: string) =>
  `<meta property="${property}" content="${content.replaceAll("&", "&amp;").replaceAll('"', "&quot;")}">`;

/** 閲覧画面の HTML に、題名と、出す中身と、head の中に足す要素を書き入れる */
function filledPage(
  page: Response,
  title: string,
  opening: ViewOpening | ViewRefusal,
  elements: readonly string[] = [],
): Response {
  // JSON の中の「</script>」で HTML の要素が終わらないようにする
  const json = JSON.stringify(opening).replaceAll("<", "\\u003c");
  return new HTMLRewriter()
    .on("title", { element: (element) => void element.setInnerContent(title) })
    .on("head", {
      element(head) {
        const data = `<script type="application/json" id="opening">${json}</script>`;
        for (const each of [...elements, data]) head.append(each, { html: true });
      },
    })
    .transform(page);
}

/** サイトの画面の HTML に、filledPage と同じものと、アドレスを貼った先に出る題名を書き入れて返す */
async function sitePage(
  { env, url }: Site,
  status: number,
  title: string,
  opening: ViewOpening | ViewRefusal,
  elements: readonly string[],
): Promise<Response> {
  const page = await env.ASSETS.fetch(new URL("/", url));
  const { body } = filledPage(page, title, opening, [metaOf("og:title", title), ...elements]);
  return new Response(body, { status, headers: htmlHeaders });
}

/** 閲覧画面を開けない理由を書き入れた HTML を返す */
export const viewRefusalPage = (site: Site, reason: string, status: number): Promise<Response> =>
  sitePage(site, status, pageTitle(), { reason }, [noindex]);

/** 要求を送った人の閲覧画面に出す中身。image は画像の URL で、出す画像がなければ空の文字列 */
const openingOf = (
  { playerName, visibility: { secrecy }, version, content, asAuthor, isPast }: ShownSheet,
  image: string,
): ViewOpening => ({
  playerName,
  secrecy,
  version: asAuthor || !isFullyHidden(secrecy) ? version : undefined,
  content,
  image,
  isAuthor: asAuthor,
  isPast,
});

/** 一覧に非表示のシートと、名前のない過去の版に付ける、検索エンジンに載せない印 */
const noindexOf = ({ visibility, version, isPast }: ShownSheet): string[] =>
  isListed(visibility.listing) && !(isPast && version.name === "") ? [] : [noindex];

/**
 * 閲覧画面の HTML を返す。アドレスの「?log=」は出す版。
 * 「?check-view」があれば、作者として扱う人にも、ほかの人に渡すものと同じものを返す
 */
export async function openView(call: Call): Promise<Response> {
  const sheet = await shownSheetOf(call);
  const image = imageUrlOf(sheet.imageId);
  const opening = openingOf(sheet, image);
  const title = pageTitle(viewTitleOf(opening));
  const summary = sheet.game.summaryOf(sheet.content);
  return sitePage(call, 200, title, opening, [
    ...noindexOf(sheet),
    ...(summary ? [metaOf("og:description", summary)] : []),
    ...(image ? [metaOf("og:image", new URL(image, call.url).href)] : []),
  ]);
}

/**
 * ファイルに保存して、サイトにつながずに見られる閲覧画面の HTML を返す。アドレスの「?」からは openView と同じ。
 * ファイルはほかの人にも渡せるので、作者として扱う人が保存する時も、ほかの人に見せないものを消す
 */
export async function openHtml(call: Call): Promise<Response> {
  const shown = await shownSheetOf(call);
  const sheet = { ...shown, content: shown.game.contentForOthers(shown.content, "") };
  const image = sheet.imageId && (await findImage(call.env.DB, sheet.imageId));
  const opening = openingOf(sheet, image ? dataUrlOf(image.type, image.content) : "");
  return filledPage(
    new Response(await sheet.game.savedPage(), { headers: htmlHeaders }),
    pageTitle(viewTitleOf(opening)),
    opening,
    noindexOf(sheet),
  );
}
