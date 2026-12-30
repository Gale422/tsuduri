import { loginMark } from "./api";

/** このブラウザでログインしているか */
export const isLoggedIn = () => document.cookie.split("; ").includes(`${loginMark}=1`);

/** アドレスの path の後ろに、済んだ後に戻るゲームを付ける。ゲームがなければ付けない */
const withGame = (path: string, game?: string) => (game ? `${path}?game=${game}` : path);

/** ログイン画面のアドレス。game は、済んだ後に一覧画面を開くゲームの略した名前 */
export const loginUrl = (game?: string) => withGame("/login", game);

/** アカウント設定画面のアドレス。game は、済んだ後に一覧画面を開くゲームの略した名前 */
export const accountUrl = (game?: string) => withGame("/account", game);

/** ログアウトの要求を送るアドレス。game は、済んだ後に一覧画面を開くゲームの略した名前 */
export const logoutUrl = (game?: string) => withGame("/api/logout", game);

/** パスワードを再設定する画面のアドレス。どちらの値も「#」の後ろに書いて、サーバーに送らない */
export const resetUrl = (loginId: string, recoveryCode: string, game?: string) =>
  `${withGame("/login/reset", game)}#${loginId}/${recoveryCode}`;

/** ログイン ID を確かめる画面のアドレス */
export const loginIdUrl = (loginId: string, game?: string) =>
  `${withGame("/login/id", game)}#${loginId}`;
