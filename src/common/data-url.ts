/** MIME の型が type のファイルの中身を表す、data: の URL */
export const dataUrlOf = (type: string, content: Uint8Array): string =>
  `data:${type};base64,${content.toBase64()}`;
