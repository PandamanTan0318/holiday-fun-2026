const NAMES = ['million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion', 'squillion', 'bazillion', 'gazillion', 'kajillion', 'umptillion'];

/** 950, 12,300, 1.23 million. */
export function count(value: number): string {
  if (value < 1e6) return Math.floor(value + 1e-6).toLocaleString('en');
  const step = Math.min(NAMES.length, Math.floor(Math.log10(value) / 3 + 1e-9) - 1);
  const short = value / 1000 ** (step + 1);
  if (step === NAMES.length && short >= 1e6) return 'too many';
  return `${cutShort(short)} ${NAMES[step - 1]}`;
}
const cutShort = (short: number): string => {
  const places = short >= 100 ? 0 : short >= 10 ? 1 : 2;
  return (Math.floor(short * 10 ** places + 1e-6) / 10 ** places).toLocaleString('en', { minimumFractionDigits: places, maximumFractionDigits: places });
};
/** For amounts that can be less than one or two. */
export const rate = (value: number): string => (value > 0 && value < 100 && value % 1 > 0.05 && value % 1 < 0.95 ? value.toFixed(1) : count(Math.round(value)));

/** As a person would say how deep it is. */
export function deep(metres: number): string {
  if (metres < 0.001) return metres > 0 ? 'less than a millimetre' : 'none yet';
  if (metres < 0.01) return `${Math.round(metres * 1000)} mm`;
  if (metres < 1) return `${(metres * 100).toFixed(metres < 0.1 ? 1 : 0)} cm`;
  if (metres < 1000) return `${metres.toFixed(metres < 100 ? 1 : 0)} m`;
  if (metres < 9.4e14) return `${metres < 100_000 ? (metres / 1000).toFixed(1) : count(metres / 1000)} km`;
  return `${(metres / 9.461e15).toFixed(2)} light years`;
}
export function spell(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const of = (many: number, what: string) => `${many} ${what}${many === 1 ? '' : 's'}`;
  if (!hours) return of(minutes, 'minute');
  return rest ? `${of(hours, 'hour')} and ${of(rest, 'minute')}` : of(hours, 'hour');
}
