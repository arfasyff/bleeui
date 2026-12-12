export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function slugify(input: string, fallback = 'item'): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

export function codeify(input: string, fallback = 'group'): string {
  const code = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return code || fallback;
}

export function getStoreLocalDate(offsetMinutes = 480, date = new Date()): string {
  const shifted = new Date(date.getTime() + offsetMinutes * 60_000);
  return shifted.toISOString().slice(0, 10);
}

export function getStoreLocalHour(isoTimestamp: string, offsetMinutes = 480): number {
  const dt = new Date(isoTimestamp);
  const shifted = new Date(dt.getTime() + offsetMinutes * 60_000);
  return shifted.getUTCHours();
}

export function getTimezoneOffsetMinutes(raw?: string): number {
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 480;
}

export function calculatePostageSen(params: {
  totalWeightGrams: number;
  subtotalSen: number;
  baseSen: number;
  perKgSen: number;
  freePostageMinSen?: number | null;
}): {
  totalWeightGrams: number;
  billableWeightGrams: number;
  baseSen: number;
  weightFeeSen: number;
  totalFeeSen: number;
  isFree: boolean;
} {
  const totalWeightGrams = Math.max(0, Math.round(params.totalWeightGrams));
  const baseSen = Math.max(0, Math.round(params.baseSen));
  const perKgSen = Math.max(0, Math.round(params.perKgSen));
  const billableHalfKgs = totalWeightGrams > 0 ? Math.ceil(totalWeightGrams / 500) : 0;
  const billableWeightGrams = billableHalfKgs * 500;

  const isFree =
    params.freePostageMinSen !== null &&
    params.freePostageMinSen !== undefined &&
    params.freePostageMinSen > 0 &&
    params.subtotalSen >= params.freePostageMinSen;

  if (isFree) {
    return {
      totalWeightGrams,
      billableWeightGrams,
      baseSen,
      weightFeeSen: 0,
      totalFeeSen: 0,
      isFree: true,
    };
  }

  const weightFeeSen =
    billableHalfKgs > 0 && perKgSen > 0
      ? Math.round((billableHalfKgs / 2) * perKgSen)
      : 0;

  return {
    totalWeightGrams,
    billableWeightGrams,
    baseSen,
    weightFeeSen,
    totalFeeSen: baseSen + weightFeeSen,
    isFree: false,
  };
}
