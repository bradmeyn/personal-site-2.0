export type Tool = {
  slug: string;
  name: string;
  summary: string;
  /** Short label for the card's footer. */
  tag: string;
};

export const TOOLS: Tool[] = [
  {
    slug: "market-returns",
    name: "Share market returns",
    summary: "Every calendar year of Australian and international share returns since 1970, and what they add up to.",
    tag: "Market history",
  },
  {
    slug: "savings-calculator",
    name: "Savings & FIRE calculator",
    summary: "Project how savings grow, see when you'll hit a goal, or work out your FIRE number.",
    tag: "Compound growth",
  },
  {
    slug: "budget-planner",
    name: "Budget planner",
    summary: "Lay out income and spending at any frequency. Saves in your browser, exports to CSV.",
    tag: "Cash flow",
  },
  {
    slug: "income-tax-calculator",
    name: "Income tax calculator",
    summary: "Estimate Australian income tax, Medicare levy and HELP repayments, and your take-home pay.",
    tag: "Australian tax",
  },
];

export const toolBySlug = (slug: string) => {
  const tool = TOOLS.find((t) => t.slug === slug);
  if (!tool) throw new Error(`Unknown tool: ${slug}`);
  return tool;
};
