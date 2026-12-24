export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const isLeap = (year: number): boolean => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
export const daysIn = (month: number, leap: boolean): number => LENGTHS[month]! + (month === 1 && leap ? 1 : 0);
export const daysOf = (leap: boolean): number => (leap ? 366 : 365);
/** The day of the year a month begins on, counting from 0. */
export function starts(month: number, leap: boolean): number {
  let sum = 0;
  for (let i = 0; i < month; i++) sum += daysIn(i, leap);
  return sum;
}
export function date(day: number, leap: boolean): { month: number; day: number } {
  let left = Math.max(0, Math.min(daysOf(leap) - 1, Math.floor(day)));
  let month = 0;
  while (left >= daysIn(month, leap)) left -= daysIn(month++, leap);
  return { month, day: left + 1 };
}
export const written = (day: number, leap: boolean): string => {
  const at = date(day, leap);
  return `${at.day} ${MONTHS[at.month]}`;
};
/** The next one along. From January to June, that’s the one it already is. */
export const nextYear = (now: Date): number => now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
