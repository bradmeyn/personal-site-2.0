/*
  Australian resident tax, 2026–27. Figures checked against ato.gov.au on
  31 December 2026:
  - Income tax rates: "Tax rates – Australian resident" (updated 13 Aug 2026)
  - HELP: "Study and training loan repayment thresholds and rates", table 1
  - Medicare levy surcharge: "MLS income thresholds and rates for 2026–27"
  - Medicare levy low-income thresholds: the ATO has published only 2025–26
    so far, so those figures are used until 2026–27's are announced.
  - LITO: "Low income tax offset"

  Simplification: taxable income stands in for "income for MLS purposes" and
  "repayment income". Those add things like reportable fringe benefits, super
  contributions and net investment losses, which this calculator doesn't ask for.
*/

export const CURRENT_FINANCIAL_YEAR = "2026-27";

/** `min` is the first dollar taxed at `rate`, as the ATO table prints it. */
export const INCOME_TAX_BRACKETS = [
  { min: 0, max: 18_200, rate: 0 },
  { min: 18_201, max: 45_000, rate: 0.15 },
  { min: 45_001, max: 135_000, rate: 0.3 },
  { min: 135_001, max: 190_000, rate: 0.37 },
  { min: 190_001, max: Infinity, rate: 0.45 },
];

export const LOW_INCOME_TAX_OFFSET = {
  max: 700,
  /** Full offset up to here. */
  fullTo: 37_500,
  /** 5c per dollar from fullTo to midpoint, leaving $325. */
  midpoint: 45_000,
  /** Then 1.5c per dollar until it reaches zero here. */
  cutOut: 66_667,
};

/** Single, not entitled to SAPTO. 2025–26 figures (latest published). */
export const MEDICARE_LEVY = { rate: 0.02, lower: 28_011, upper: 35_013, shadeIn: 0.1 };

/** Singles. The rate applies to the whole income once it's over the base tier. */
export const MEDICARE_LEVY_SURCHARGE = [
  { upTo: 105_000, rate: 0 },
  { upTo: 123_000, rate: 0.01 },
  { upTo: 164_000, rate: 0.0125 },
  { upTo: Infinity, rate: 0.015 },
];

/** Marginal from 2025–26: only income above the threshold counts, except the top band. */
export const HELP_REPAYMENT = {
  threshold: 69_528,
  band1: { to: 129_717, rate: 0.15 },
  band2: { base: 9_028, to: 186_050, rate: 0.17 },
  /** Above band2.to: this rate on the whole repayment income. */
  topRate: 0.1,
};

export function calculateIncomeTax(taxableIncome: number): number {
  let tax = 0;
  let floor = 0;
  for (const b of INCOME_TAX_BRACKETS) {
    if (taxableIncome <= floor) break;
    tax += (Math.min(taxableIncome, b.max) - floor) * b.rate;
    floor = b.max;
  }
  return tax;
}

export function calculateLowIncomeOffset(taxableIncome: number): number {
  const { max, fullTo, midpoint, cutOut } = LOW_INCOME_TAX_OFFSET;
  if (taxableIncome <= fullTo) return max;
  if (taxableIncome <= midpoint) return max - (taxableIncome - fullTo) * 0.05;
  if (taxableIncome <= cutOut) return Math.max(0, 325 - (taxableIncome - midpoint) * 0.015);
  return 0;
}

export function calculateMedicareLevy(taxableIncome: number): number {
  const { rate, lower, shadeIn } = MEDICARE_LEVY;
  if (taxableIncome <= lower) return 0;
  // Shades in at 10c per dollar over the lower threshold until that passes the full 2%.
  return Math.min((taxableIncome - lower) * shadeIn, taxableIncome * rate);
}

export function calculateMedicareLevySurcharge(income: number): number {
  const tier = MEDICARE_LEVY_SURCHARGE.find((t) => income <= t.upTo)!;
  return income * tier.rate;
}

export function calculateHELPRepayment(income: number): number {
  const { threshold, band1, band2, topRate } = HELP_REPAYMENT;
  if (income <= threshold) return 0;
  if (income <= band1.to) return (income - threshold) * band1.rate;
  if (income <= band2.to) return band2.base + (income - band1.to) * band2.rate;
  return income * topRate;
}

export interface TaxResult {
  taxableIncome: number;
  incomeTax: number;
  lowIncomeOffset: number;
  medicareLevy: number;
  medicareLevySurcharge: number;
  helpRepayment: number;
  totalTax: number;
}

export function calculatePersonalTax(
  income: number,
  deductions: number,
  hasInsurance: boolean,
  hasHelpDebt: boolean,
): TaxResult {
  const taxableIncome = Math.max(0, income - deductions);

  const grossTax = calculateIncomeTax(taxableIncome);
  // LITO is non-refundable: it can take income tax to zero but no further.
  const lowIncomeOffset = Math.min(calculateLowIncomeOffset(taxableIncome), grossTax);
  const incomeTax = grossTax - lowIncomeOffset;

  const medicareLevy = calculateMedicareLevy(taxableIncome);
  const medicareLevySurcharge = hasInsurance ? 0 : calculateMedicareLevySurcharge(taxableIncome);
  const helpRepayment = hasHelpDebt ? calculateHELPRepayment(taxableIncome) : 0;

  return {
    taxableIncome,
    incomeTax,
    lowIncomeOffset,
    medicareLevy,
    medicareLevySurcharge,
    helpRepayment,
    totalTax: incomeTax + medicareLevy + medicareLevySurcharge + helpRepayment,
  };
}
