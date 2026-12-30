/** 書式を変換しない複数の行の、前に書く行 */
export const fenceStart = /^```[ \t]*$/;
/** 書式を変換しない複数の行の、後ろに書く行 */
export const fenceEnd = /^ {0,3}`{3,}[ \t]*$/;

/** 前に書く行から、後ろに書く行か文字の終わりまで。行を分けるのは「\n」だけ */
const fenced = /(?<![^\n])(```[ \t]*(?![^\n])[^]*?(?:\n {0,3}`{3,}[ \t]*(?![^\n])|$))/;

/** 複数行の文字の、書式を変換しない複数の行の外を replace の結果に替える */
export const replaceOutsideFences = (text: string, replace: (part: string) => string): string =>
  text
    .split(fenced)
    // 外と中を繰り返す
    .map((part, index) => (index % 2 === 0 ? replace(part) : part))
    .join("");

/** 複数行の文字の、コメントアウトの行を replace の結果に替える。行の終わりの改行と、書式を変換しない複数の行は残す */
export const replaceComments = (text: string, replace: (comment: string) => string): string =>
  replaceOutsideFences(text, (part) =>
    part.replace(/(?<![^\n])\/\/[^\n]*/g, (comment) => replace(comment)),
  );
