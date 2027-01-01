import { ANNUAL_RETURNS, FIRST_YEAR, LAST_YEAR } from "./market-returns-data";

export { FIRST_YEAR, LAST_YEAR };

export type Market = "au" | "intl";

export type YearReturn = { year: number; pct: number };

export const MARKETS: Record<Market, { label: string; short: string }> = {
  au: { label: "Australian shares", short: "Australia" },
  intl: { label: "International shares", short: "International" },
};

export function series(market: Market): YearReturn[] {
  const col = market === "au" ? 1 : 2;
  return ANNUAL_RETURNS.map((r) => ({ year: r[0], pct: r[col] }));
}

/** Compound growth of $1 across the given years. */
export const growth = (years: YearReturn[]) => years.reduce((acc, y) => acc * (1 + y.pct / 100), 1);

/** Average yearly return once compounding is taken into account, in %. */
export const annualised = (years: YearReturn[]) =>
  years.length ? (growth(years) ** (1 / years.length) - 1) * 100 : 0;

export const between = (data: YearReturn[], from: number, to: number) =>
  data.filter((y) => y.year >= from && y.year <= to);

export function summary(years: YearReturn[]) {
  const sorted = [...years].sort((a, b) => a.pct - b.pct);
  const positive = years.filter((y) => y.pct > 0).length;
  return {
    count: years.length,
    annualised: annualised(years),
    growth: growth(years),
    positive,
    negative: years.length - positive,
    best: sorted.at(-1)!,
    worst: sorted[0],
  };
}

/**
 * 10-point return ranges, with open-ended ranges at each end so a handful of
 * extreme years don't stretch the chart.
 */
export const BUCKET_MIN = -30;
export const BUCKET_MAX = 50;
export const BUCKET_SIZE = 10;

export type Bucket = { from: number; to: number; label: string; years: YearReturn[] };

export function buckets(data: YearReturn[]): Bucket[] {
  const out: Bucket[] = [{ from: -Infinity, to: BUCKET_MIN, label: `< ${BUCKET_MIN}%`, years: [] }];
  for (let lo = BUCKET_MIN; lo < BUCKET_MAX; lo += BUCKET_SIZE) {
    out.push({ from: lo, to: lo + BUCKET_SIZE, label: `${lo} to ${lo + BUCKET_SIZE}%`, years: [] });
  }
  out.push({ from: BUCKET_MAX, to: Infinity, label: `> ${BUCKET_MAX}%`, years: [] });
  for (const y of data) out.find((b) => y.pct >= b.from && y.pct < b.to)!.years.push(y);
  // Lowest return at the bottom of each column.
  for (const b of out) b.years.sort((a, b2) => a.pct - b2.pct);
  return out;
}
