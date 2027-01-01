/*
  Calendar-year total returns (%, in Australian dollars), 1970–2025.

  Source: Vanguard Asset Class Tool (insights.vanguard.com.au/static/asset-class),
  data supplied by Andex Charts Pty Ltd. Monthly index returns compounded to
  calendar years; checked against the tool's own averages, minimums and maximums.
  - Australian shares: Vanguard's "Australian Shares" series (MSCI Australia
    Gross Total Return before 1980)
  - International shares: MSCI World ex-Australia Net Total Return, in A$

  Before fees and taxes. Refresh each January from the tool.
*/

export const FIRST_YEAR = 1970;
export const LAST_YEAR = 2025;

/** [year, Australian shares %, International shares %] */
export const ANNUAL_RETURNS: readonly (readonly [number, number, number])[] = [
  [1970, -19.19, -2.68],
  [1971, -7.49, 11.72],
  [1972, 15.38, 16.74],
  [1973, -26.27, -28.92],
  [1974, -24.03, -15.03],
  [1975, 57.23, 38.12],
  [1976, 3.77, 31.52],
  [1977, 6.74, -4.22],
  [1978, 21.03, 15.54],
  [1979, 49.47, 14.67],
  [1980, 48.86, 17.35],
  [1981, -12.94, 0.3],
  [1982, -13.87, 27.15],
  [1983, 66.8, 32.31],
  [1984, -2.26, 14.31],
  [1985, 44.06, 70.76],
  [1986, 52.21, 45.62],
  [1987, -7.85, 7.01],
  [1988, 17.88, 4.13],
  [1989, 17.4, 26.15],
  [1990, -17.52, -15.09],
  [1991, 34.24, 19.96],
  [1992, -2.81, 4.6],
  [1993, 40.46, 24.2],
  [1994, -8.81, -8.06],
  [1995, 20.72, 26.05],
  [1996, 14.34, 6.24],
  [1997, 11.42, 41.63],
  [1998, 8.48, 32.34],
  [1999, 19.3, 17.2],
  [2000, 5.02, 2.19],
  [2001, 10.13, -9.96],
  [2002, -8.1, -27.44],
  [2003, 15.86, -0.76],
  [2004, 27.57, 9.94],
  [2005, 21.09, 16.84],
  [2006, 24.97, 11.49],
  [2007, 17.95, -2.6],
  [2008, -40.38, -24.92],
  [2009, 39.58, -0.29],
  [2010, 3.31, -2.04],
  [2011, -11.43, -5.34],
  [2012, 18.84, 14.14],
  [2013, 19.66, 48.03],
  [2014, 5.02, 15.01],
  [2015, 3.78, 11.8],
  [2016, 11.65, 7.92],
  [2017, 12.47, 13.38],
  [2018, -3.53, 1.52],
  [2019, 24.06, 27.97],
  [2020, 3.64, 5.73],
  [2021, 17.74, 29.58],
  [2022, -2.96, -12.52],
  [2023, 12.98, 23.23],
  [2024, 11.44, 31.18],
  [2025, 10.56, 12.53],
];
