/** 要求を断る時に投げる例外。status は HTTP の状態コード、message は利用者に見せる理由 */
export class Refusal extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
