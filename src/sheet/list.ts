/** 一覧の行のうち、どのゲームのシートの中身からも決まる値 */
export interface CommonListValues {
  name: string;
  epithet: string;
  tags: string[];
}

/** 一覧の行。values は、シートの中身から決まる値のうち、見る人に見せるもの */
export interface ListRow<Values extends CommonListValues = CommonListValues> {
  /** シートの ID */
  id: string;
  /** 持ち主のプレイヤー名 */
  player: string;
  /** 最新の版を保存した日時の、1970 年 1 月 1 日の 0 時（協定世界時）からの秒数。見る人に見せない時は null */
  savedAt: number | null;
  /** 一覧に非表示のシートか */
  unlisted: boolean;
  values: Partial<Values>;
}

/** 一覧画面を開くのに要るもの。見る人に見せる行の全部 */
export type ListOpening<Values extends CommonListValues = CommonListValues> = ListRow<Values>[];

/** 二つ名と名前をつないだもの。どちらも空なら空の文字列 */
export const fullNameOf = ({ name = "", epithet = "" }: Partial<CommonListValues>) =>
  epithet ? `“${epithet}”${name}` : name;
