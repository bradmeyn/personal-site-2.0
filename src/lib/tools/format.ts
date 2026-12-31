const whole = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: 2 });

/** Dollars, e.g. $12,345. */
export const money = (n: number, withCents = false) => (withCents ? cents : whole).format(n);

/** Compact axis labels: $850K, $1.2M. */
export const shortMoney = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `$${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`
    : Math.abs(n) >= 1000
      ? `$${Math.round(n / 1000)}K`
      : `$${Math.round(n)}`;

/** 0.075 → "7.5%". */
export const percent = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;
