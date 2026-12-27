import type { IndicatorResult } from '../api/types';

export function indicatorNumber(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string') return undefined;
  if (typeof value === 'string' && !value.trim()) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

/** API labels use Jalali dates; request dimensions retain Gregorian dates. */
export function indicatorPeriodKey(value: string): string {
  const normalized = value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replaceAll('/', '-');
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:T.*)?$/.exec(normalized);
  if (!match) return normalized;
  const [, year, month, day] = match;
  const key = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  if (Number(year) < 1700) return key;
  const date = new Date(`${key}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return normalized;
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    timeZone: 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  return ['year', 'month', 'day']
    .map((type) => parts.find((part) => part.type === type)?.value ?? '')
    .join('-');
}

export function indicatorPeriodValue(result: IndicatorResult | undefined, period: string) {
  if (!result?.success || !period) return undefined;
  const key = indicatorPeriodKey(period);
  const index = result.x.findIndex((value) => indicatorPeriodKey(value) === key);
  return index < 0 ? undefined : indicatorNumber(result.y[index]);
}

export function indicatorChange(current: number | undefined, comparison: number | undefined) {
  if (current === undefined || comparison === undefined || comparison === 0) return undefined;
  const change = ((current - comparison) / Math.abs(comparison)) * 100;
  return Number.isFinite(change) ? change : undefined;
}
