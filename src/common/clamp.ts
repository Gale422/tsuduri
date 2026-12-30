/** value を min から max までに収めた値 */
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));
