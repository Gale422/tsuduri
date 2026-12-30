/** min から max までの、でたらめな整数 */
export const randomInteger = (min: number, max: number): number =>
  min + Math.floor(Math.random() * (max - min + 1));
