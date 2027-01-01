/*
  Brokerage for buying and selling ASX-listed ETFs, online, standard accounts.
  Checked on each platform's own site on 1 January 2027:
  - Betashares Direct: betashares.com.au/direct/faq
  - Vanguard Personal Investor: vanguard.com.au/personal/invest-with-us/fees-and-costs
  - Stake: hellostake.com/au/pricing
  - CMC Invest: cmcmarkets.com/en-au/stockbroking/pricing
  - CommSec: commsec.com.au/support/rates-and-fees.html
  All amounts include GST.
*/

export type Side = "buy" | "sell";

export type Platform = {
  id: string;
  name: string;
  chess: boolean;
  /** Who holds the shares when it isn't CHESS sponsored. */
  custodian?: string;
  /** One line on the pricing, for tables and labels. */
  pricing: string;
  /** Anything that changes the numbers. */
  caveat?: string;
  href: string;
  fee: (amount: number, side: Side) => number;
};

export const PLATFORMS: Platform[] = [
  {
    id: "betashares",
    name: "Betashares Direct",
    chess: false,
    custodian: "Citigroup",
    pricing: "$0 to buy or sell ASX ETFs",
    caveat: "Betashares keeps the interest on uninvested cash.",
    href: "https://www.betashares.com.au/direct/faq",
    fee: () => 0,
  },
  {
    id: "vanguard",
    name: "Vanguard Personal Investor",
    chess: false,
    custodian: "JPMorgan",
    pricing: "$0 to buy Vanguard ETFs, $9 to sell",
    caveat: "Vanguard's own ETFs only. Other ASX shares are $9 each way plus 0.10% a year.",
    href: "https://www.vanguard.com.au/personal/invest-with-us/fees-and-costs",
    fee: (_, side) => (side === "buy" ? 0 : 9),
  },
  {
    id: "stake",
    name: "Stake",
    chess: true,
    pricing: "$3 a trade, 0.01% above $30,000",
    href: "https://hellostake.com/au/pricing",
    fee: (amount) => (amount > 30_000 ? amount * 0.0001 : 3),
  },
  {
    id: "cmc",
    name: "CMC Invest",
    chess: true,
    pricing: "$0 for a first buy up to $1,000, then $11 or 0.10%",
    caveat: "The free buy is once per ETF per day. Sells are always charged.",
    href: "https://www.cmcmarkets.com/en-au/stockbroking/pricing",
    fee: (amount, side) => (side === "buy" && amount <= 1_000 ? 0 : Math.max(11, amount * 0.001)),
  },
  {
    id: "commsec",
    name: "CommSec",
    chess: true,
    pricing: "$5 up to $1,000, rising in steps to 0.12% above $25,000",
    caveat: "These rates need trades settled through a CommBank CDIA account.",
    href: "https://www.commsec.com.au/support/rates-and-fees.html",
    fee: (amount) =>
      amount <= 1_000 ? 5 : amount <= 3_000 ? 10 : amount <= 10_000 ? 19.95 : amount <= 25_000 ? 29.95 : amount * 0.0012,
  },
];

export const EXAMPLE_AMOUNTS = [500, 1_000, 2_500, 5_000, 10_000, 25_000];

export const FEES_CHECKED = "1 January 2027";
