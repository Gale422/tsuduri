/** 新しいパスワードを照合するもの。どちらも 16 進の文字 */
export interface NewPassword {
  salt: string;
  /** パスワードとソルトから計算した値 */
  passwordKey: string;
}

/** ソルトを受け取るアカウントを指すもの。どちらか 1 つを持つ */
export interface SaltRequest {
  loginId?: string;
  recoveryCode?: string;
}

/** アカウントを作る時に送るもの */
export interface RegisterRequest extends NewPassword {
  loginId: string;
  turnstileToken: string;
}

/** ログインする時に送るもの */
export interface LoginRequest {
  loginId: string;
  passwordKey: string;
}

/** ログインした時に受け取るもの。まだ決めていないユーザー名は空の文字列 */
export interface LoginResponse {
  playerName: string;
}

/** 復旧用の番号でアカウントの持ち主だと示すもの */
export interface RecoveryRequest {
  loginId: string;
  recoveryCode: string;
}

/** パスワードを再設定する時に送るもの */
export interface ResetRequest extends RecoveryRequest, NewPassword {}

/** ログイン ID を調べる時に送るもの */
export interface FindIdRequest {
  recoveryCode: string;
  passwordKey: string;
}

/** アカウント設定画面を開くのに要るもの */
export interface AccountOpening {
  loginId: string;
  playerName: string;
  recoveryCode: string;
}

/** パスワードを変える時に送るもの。currentKey は、今のパスワードと今のソルトから計算した値 */
export interface PasswordRequest extends NewPassword {
  currentKey: string;
}

/** ログイン中かを画面から読むための Cookie の名前。値はログイン中なら 1 */
export const loginMark = "logged-in";

/** ソルトと、パスワードから計算した値の、バイト数 */
export const saltBytes = 16;
export const passwordKeyBytes = 32;

const isHex = (text: string, bytes: number): boolean =>
  text.length === bytes * 2 && /^[0-9a-f]+$/.test(text);

/** 決めた長さの 16 進の文字の組か */
export const isNewPassword = ({ salt, passwordKey }: NewPassword): boolean =>
  isHex(salt, saltBytes) && isHex(passwordKey, passwordKeyBytes);

/** ユーザー名の文字数の上限 */
export const playerNameLimit = 100;

/** 受け付けるユーザー名か。書いてある名前の前と後ろに空白がなく、上限の文字数に収まるもの */
export const isPlayerName = (name: string): boolean =>
  name !== "" && name === name.trim() && [...name].length <= playerNameLimit;

/** 新しいアカウントに付けられるログイン ID の形を表す、正規表現の部品。入力欄の pattern にも使える */
export const loginIdPattern = String.raw`[0-9A-Za-z_\-]{3,32}`;

const wholeLoginId = new RegExp(`^${loginIdPattern}$`, "v");

/** 新しいアカウントに付けられるログイン ID か */
export const isLoginId = (id: string): boolean => wholeLoginId.test(id);
