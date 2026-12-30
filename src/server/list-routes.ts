import { normalizedTags } from "../sheet/tags";
import type { Call } from "./call";
import { gameNamed } from "./games";
import { listOpeningJson } from "./list";
import { findSender, isAdmin } from "./login-routes";

/**
 * 一覧画面を開くのに要るものを返す。
 * アドレスに「?mylist」があれば自分のシートだけを見る。「?tag=」は検索するタグ
 */
export async function openList(call: Call): Promise<Response> {
  const { env, params, url } = call;
  const game = params.game!;
  gameNamed(game);
  const account = await findSender(call);
  const json = await listOpeningJson(env.DB, game, {
    account: account?.id,
    isAdmin: account !== undefined && isAdmin(env, account),
    mylist: url.searchParams.has("mylist"),
    tag: normalizedTags(url.searchParams.get("tag") ?? "").trim(),
  });
  return new Response(json, { headers: { "content-type": "application/json" } });
}
