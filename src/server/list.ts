/** 一覧を見る人と、見る範囲 */
export interface ListViewing {
  /** ログインしているアカウント */
  account?: number;
  isAdmin: boolean;
  /** 自分のシートだけを見るか */
  mylist: boolean;
  /** 検索するタグ。検索しなければ空の文字列 */
  tag: string;
}

/**
 * 一覧画面を開くのに要るものの JSON を作る。
 * 作者として扱う人には行の値を全部、ほかの人には見せる値だけを入れる。
 * 一覧に非表示のシートは、管理者と、自分のシートだけを見る時と、見せるタグが検索するタグと同じ時だけ入れる
 */
export async function listOpeningJson(
  db: D1Database,
  game: string,
  { account, isAdmin, mylist, tag }: ListViewing,
): Promise<string> {
  // 1 つの条件にまとめると、自分のシートだけを見る時も全部のシートを読んでしまう
  const ownOnly = mylist ? "and owner = ?2" : "";
  const { results } = await db
    .prepare(
      `with seen as (
         select *, owner is ?2 or ?3 as full from sheets where game = ?1 ${ownOnly}
       ),
       shown as (
         select *, case when full then author_values else other_values end as shown_values from seen
       )
       select json_object(
         'id', shown.id,
         'player', player_name,
         'savedAt', case when full or secrecy <> 'all' then saved_at end,
         'unlisted', json(iif(listing = '', 'true', 'false')),
         'values', json(shown_values)
       ) as row
       from shown join accounts on accounts.id = shown.owner
       where listing = '1' or ?3 or ?4
         or (?5 <> '' and exists (
           select 1 from json_each(shown_values, '$.tags') where value = ?5
         ))`,
    )
    .bind(game, account ?? null, Number(isAdmin), Number(mylist), tag)
    .all<{ row: string }>();
  // 行の JSON を読み取らずに、そのままつなぐ
  return `[${results.map(({ row }) => row).join(",")}]`;
}
