export interface PostageCalculation {
  totalWeightGrams: number;
  billableWeightGrams: number;
  baseSen: number;
  weightFeeSen: number;
  totalFeeSen: number;
  isFree: boolean;
}

/**
 * Calculates postage fee:
 *   baseSen + (ceil(totalWeightGrams / 500) * 0.5 kg) * perKgSen
 * Rounded up to the nearest 500g increment.
 * Returns 0 if freePostageMinSen is met.
 */
export function calculatePostageSen(params: {
  totalWeightGrams: number;
  subtotalSen: number;
  baseSen: number;
  perKgSen: number;
  freePostageMinSen?: number | null;
}): PostageCalculation {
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

export function formatWeight(grams: number): string {
  if (grams <= 0) return '0g';
  if (grams < 1000) return `${grams}g`;
  const kg = grams / 1000;
  return `${Number.isInteger(kg) ? kg.toFixed(0) : kg.toFixed(2).replace(/0$/, '')}kg`;
}
