/** シートの ID の文字数 */
export const sheetIdLength = 6;

/** シートの ID の形を表す、正規表現の部品 */
export const sheetIdPattern = `[0-9A-Za-z]{${sheetIdLength}}`;

const wholeId = new RegExp(`^${sheetIdPattern}$`);

/** シートの ID の形か */
export const isSheetId = (id: string): boolean => wholeId.test(id);
