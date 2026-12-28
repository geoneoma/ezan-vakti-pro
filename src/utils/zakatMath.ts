export const NISAB_GOLD_GRAMS = 80.18;
export const ZAKAT_RATE = 0.025;

export interface ZakatInput {
  goldPricePerGram: number;
  cash: number;
  goldGrams: number;
  silverValue: number;
  investments: number;
  receivables: number;
  debts: number;
}

export interface ZakatResult {
  nisabThreshold: number;
  grossAssets: number;
  debts: number;
  netZakatable: number;
  isEligible: boolean;
  zakatDue: number;
}

function safeNonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Calculates Zakat liability using Diyanet's 80.18g gold nisab standard and 2.5% rate.
 */
export function calculateZakat(input: ZakatInput): ZakatResult {
  const goldPrice = safeNonNegative(input.goldPricePerGram);
  const nisabThreshold = goldPrice * NISAB_GOLD_GRAMS;

  const goldValue = safeNonNegative(input.goldGrams) * goldPrice;
  const grossAssets =
    safeNonNegative(input.cash) +
    goldValue +
    safeNonNegative(input.silverValue) +
    safeNonNegative(input.investments) +
    safeNonNegative(input.receivables);

  const debts = safeNonNegative(input.debts);
  const netZakatable = Math.max(0, grossAssets - debts);
  const isEligible = nisabThreshold > 0 && netZakatable >= nisabThreshold;
  const zakatDue = isEligible ? netZakatable * ZAKAT_RATE : 0;

  return {
    nisabThreshold,
    grossAssets,
    debts,
    netZakatable,
    isEligible,
    zakatDue,
  };
}

export function calculateFitre(personCount: number, fitrePerPerson: number): number {
  const safePeople = Math.max(0, Math.floor(safeNonNegative(personCount)));
  const safeAmount = safeNonNegative(fitrePerPerson);
  return safePeople * safeAmount;
}
