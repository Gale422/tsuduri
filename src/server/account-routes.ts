import { isLoginId, isNewPassword, isPlayerName } from "../account/api";
import type {
  AccountOpening,
  FindIdRequest,
  LoginRequest,
  LoginResponse,
  PasswordRequest,
  RecoveryRequest,
  RegisterRequest,
  ResetRequest,
  SaltRequest,
} from "../account/api";
import { fields, optional, text } from "../common/reader";
import {
  changePassword,
  createAccount,
  deleteAccount,
  findLoginId,
  findSalt,
  isRecoverable,
  lockingMinutes,
  logIn,
  recoveryCodeOf,
  renameAccount,
  resetPassword,
} from "./accounts";
import { bodyOf, misshapen } from "./body";
import { done, nowInSeconds } from "./call";
import type { Call } from "./call";
import { accountOf, clearLogin, keepLogin, loginKeyOf } from "./login-routes";
import { Refusal } from "./refusal";
import { isHuman } from "./turnstile";

const newPasswordReaders = { salt: text(), passwordKey: text() };
const recoveryReaders = { loginId: text(), recoveryCode: text() };

const readSaltRequest = fields<SaltRequest>({
  loginId: optional(text()),
  recoveryCode: optional(text()),
});
const readRegisterRequest = fields<RegisterRequest>({
  ...newPasswordReaders,
  loginId: text(),
  turnstileToken: text(),
});
const readLoginRequest = fields<LoginRequest>({ loginId: text(), passwordKey: text() });
const readRecoveryRequest = fields<RecoveryRequest>(recoveryReaders);
const readResetRequest = fields<ResetRequest>({ ...recoveryReaders, ...newPasswordReaders });
const readFindIdRequest = fields<FindIdRequest>({ recoveryCode: text(), passwordKey: text() });
const readNameRequest = fields<{ playerName: string }>({ playerName: text() });
const readPasswordRequest = fields<PasswordRequest>({ ...newPasswordReaders, currentKey: text() });
const readRemovalRequest = fields<{ passwordKey: string }>({ passwordKey: text() });

const wrongIdOrPassword = () => new Refusal(403, "ID かパスワードが違います。");
const wrongIdOrCode = () => new Refusal(403, "ID か復旧用の番号が違います。");
const wrongCodeOrPassword = () => new Refusal(403, "復旧用の番号かパスワードが違います。");

/** アカウントを作るのに要る、Turnstile のサイトキーを返す */
export const openRegistration = ({ env }: Call): Response =>
  Response.json({ turnstileSiteKey: env.TURNSTILE_SITE_KEY });

/** アカウントを作ってログインさせる */
export async function register(call: Call): Promise<Response> {
  const { env } = call;
  const { loginId, turnstileToken, ...password } = await bodyOf(call, readRegisterRequest);
  if (!isLoginId(loginId) || !isNewPassword(password)) throw misshapen();
  if (!(await isHuman(env.TURNSTILE_SECRET_KEY, turnstileToken))) {
    throw new Refusal(403, "人間かを確かめられませんでした。もう一度試してください。");
  }
  const key = await createAccount(env.DB, loginId, password, nowInSeconds());
  if (!key) throw new Refusal(409, "この ID はもう使われています。");
  keepLogin(call, key);
  return done();
}

/** ログイン ID か復旧用の番号が指すアカウントのソルトを返す */
export async function sendSalt(call: Call): Promise<Response> {
  const request = await bodyOf(call, readSaltRequest);
  const salt = await findSalt(call.env.DB, request);
  if (salt) return Response.json({ salt });
  throw request.loginId === undefined ? wrongCodeOrPassword() : wrongIdOrPassword();
}

/** ログインさせる */
export async function startLogin(call: Call): Promise<Response> {
  const { loginId, passwordKey } = await bodyOf(call, readLoginRequest);
  const attempt = await logIn(call.env.DB, loginId, passwordKey, nowInSeconds());
  if (attempt === "合わない") throw wrongIdOrPassword();
  if (attempt === "停止中") {
    throw new Refusal(
      429,
      `パスワードを続けて間違えたので、この ID では ${lockingMinutes} 分の間ログインできません。`,
    );
  }
  keepLogin(call, attempt.key);
  return Response.json({ playerName: attempt.playerName } satisfies LoginResponse);
}

/** ログイン ID と復旧用の番号が合うかを確かめる */
export async function checkRecovery(call: Call): Promise<Response> {
  if (!(await isRecoverable(call.env.DB, await bodyOf(call, readRecoveryRequest)))) {
    throw wrongIdOrCode();
  }
  return done();
}

/** 復旧用の番号でパスワードを再設定する */
export async function putRecoveredPassword(call: Call): Promise<Response> {
  const { loginId, recoveryCode, ...password } = await bodyOf(call, readResetRequest);
  if (!isNewPassword(password)) throw misshapen();
  if (!(await resetPassword(call.env.DB, { loginId, recoveryCode }, password))) {
    throw wrongIdOrCode();
  }
  return done();
}

/** 復旧用の番号とパスワードが合うアカウントのログイン ID を返す */
export async function sendLoginId(call: Call): Promise<Response> {
  const { recoveryCode, passwordKey } = await bodyOf(call, readFindIdRequest);
  const loginId = await findLoginId(call.env.DB, recoveryCode, passwordKey);
  if (!loginId) throw wrongCodeOrPassword();
  return Response.json({ loginId });
}

/** アカウント設定画面を開くのに要るものを返す */
export async function openAccount(call: Call): Promise<Response> {
  const { id, loginId, playerName } = await accountOf(call);
  const recoveryCode = await recoveryCodeOf(call.env.DB, id);
  return Response.json({ loginId, playerName, recoveryCode } satisfies AccountOpening);
}

/** ユーザー名を替える */
export async function putPlayerName(call: Call): Promise<Response> {
  const { id } = await accountOf(call);
  const { playerName } = await bodyOf(call, readNameRequest);
  if (!isPlayerName(playerName)) throw misshapen();
  await renameAccount(call.env.DB, id, playerName);
  return done();
}

/** パスワードを替えて、ほかの端末をログアウトさせる */
export async function putPassword(call: Call): Promise<Response> {
  const { id } = await accountOf(call);
  const { currentKey, ...password } = await bodyOf(call, readPasswordRequest);
  if (!isNewPassword(password)) throw misshapen();
  if (!(await changePassword(call.env.DB, id, currentKey, password, loginKeyOf(call)!))) {
    throw new Refusal(403, "今のパスワードが違います。");
  }
  return done();
}

/** 要求を送ったアカウントを、持ち主のシートと一緒に消す */
export async function removeAccount(call: Call): Promise<Response> {
  const { id } = await accountOf(call);
  const { passwordKey } = await bodyOf(call, readRemovalRequest);
  if (!(await deleteAccount(call.env.DB, id, passwordKey))) {
    throw new Refusal(403, "パスワードが違います。");
  }
  clearLogin(call);
  return done();
}
