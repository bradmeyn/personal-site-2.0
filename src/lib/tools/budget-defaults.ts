import type { FrequencyType } from "./frequencies";

export type BudgetItem = {
  id: string;
  name: string;
  amount: number;
  category: string;
  frequency: FrequencyType;
  type: "income" | "expense";
};

export type Categories = Record<BudgetItem["type"], string[]>;

type Seed = [name: string, amount: number, frequency: FrequencyType, category: string];

const income: Seed[] = [
  ["Salary (after tax)", 2_600, "fortnightly", "Wages & salary"],
  ["Bonus", 3_000, "annually", "Wages & salary"],
  ["Interest", 40, "monthly", "Investments"],
  ["Dividends", 300, "quarterly", "Investments"],
];

const expense: Seed[] = [
  ["Rent or mortgage", 600, "weekly", "Housing & utilities"],
  ["Council rates", 450, "quarterly", "Housing & utilities"],
  ["Electricity & gas", 500, "quarterly", "Housing & utilities"],
  ["Internet & phone", 120, "monthly", "Housing & utilities"],
  ["Groceries", 180, "weekly", "Food"],
  ["Takeaway & eating out", 60, "weekly", "Food"],
  ["Fuel", 60, "weekly", "Transport"],
  ["Registration", 900, "annually", "Transport"],
  ["Car insurance", 1_200, "annually", "Transport"],
  ["Servicing", 500, "annually", "Transport"],
  ["Health insurance", 180, "monthly", "Health"],
  ["Gym", 20, "weekly", "Health"],
  ["Streaming", 30, "monthly", "Entertainment"],
  ["Hobbies", 100, "monthly", "Entertainment"],
  ["Holiday fund", 150, "fortnightly", "Savings & investing"],
  ["ETF investing", 300, "monthly", "Savings & investing"],
];

const toItems = (seeds: Seed[], type: BudgetItem["type"]): Omit<BudgetItem, "id">[] =>
  seeds.map(([name, amount, frequency, category]) => ({ name, amount, frequency, category, type }));

/** The example budget shown on a first visit. Ids are added when it's loaded. */
export const EXAMPLE_ITEMS = [...toItems(income, "income"), ...toItems(expense, "expense")];

export const EXAMPLE_CATEGORIES: Categories = {
  income: [...new Set(income.map((s) => s[3]))],
  expense: [...new Set(expense.map((s) => s[3]))],
};
