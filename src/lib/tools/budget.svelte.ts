import { FREQUENCIES, convertToFrequency, type FrequencyType } from "./frequencies";
import { EXAMPLE_CATEGORIES, EXAMPLE_ITEMS, type BudgetItem, type Categories } from "./budget-defaults";
import type { CsvData } from "./csv";

export type { BudgetItem, Categories };

const STORAGE_KEY = "bm-budget-v1";

const exampleItems = (): BudgetItem[] => EXAMPLE_ITEMS.map((item) => ({ ...item, id: crypto.randomUUID() }));
const exampleCategories = (): Categories => structuredClone(EXAMPLE_CATEGORIES);

/** Sum a list of items, expressed per `to` period. */
export const totalOf = (items: BudgetItem[], to: FrequencyType) =>
  items.reduce((acc, i) => acc + convertToFrequency(i.amount, i.frequency, to), 0);

/**
 * The budget, kept in the browser's localStorage. Nothing leaves the device.
 * Every mutation saves; `load()` runs once on mount so the server render shows
 * the example and hydration swaps in a saved budget.
 */
export class Budget {
  frequency = $state<FrequencyType>("monthly");
  items = $state<BudgetItem[]>(exampleItems());
  categories = $state<Categories>(exampleCategories());

  income = $derived(this.items.filter((i) => i.type === "income"));
  expenses = $derived(this.items.filter((i) => i.type === "expense"));
  totalIncome = $derived(totalOf(this.income, this.frequency));
  totalExpenses = $derived(totalOf(this.expenses, this.frequency));
  leftOver = $derived(this.totalIncome - this.totalExpenses);

  expenseByCategory = $derived(
    this.categories.expense
      .map((category) => ({
        category,
        total: totalOf(
          this.expenses.filter((i) => i.category === category),
          this.frequency,
        ),
      }))
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total),
  );

  itemsIn(type: BudgetItem["type"], category: string) {
    return this.items.filter((i) => i.type === type && i.category === category);
  }

  // Items -------------------------------------------------------------------

  addItem(type: BudgetItem["type"], category: string, name = "", amount = 0) {
    const item: BudgetItem = { id: crypto.randomUUID(), name, amount, category, frequency: "monthly", type };
    this.items.push(item);
    this.save();
    return item.id;
  }

  updateItem(id: string, patch: Partial<Omit<BudgetItem, "id" | "type">>) {
    const item = this.items.find((i) => i.id === id);
    if (!item) return;
    Object.assign(item, patch);
    this.save();
  }

  removeItem(id: string) {
    this.items = this.items.filter((i) => i.id !== id);
    this.save();
  }

  // Categories --------------------------------------------------------------

  /** Returns false if the name is empty or taken. */
  addCategory(type: BudgetItem["type"], name: string) {
    const clean = name.trim();
    if (!clean || this.categories[type].includes(clean)) return false;
    this.categories[type].push(clean);
    this.save();
    return true;
  }

  renameCategory(type: BudgetItem["type"], from: string, to: string) {
    const clean = to.trim();
    if (!clean || clean === from || this.categories[type].includes(clean)) return false;
    const index = this.categories[type].indexOf(from);
    if (index === -1) return false;
    this.categories[type][index] = clean;
    for (const item of this.items) if (item.type === type && item.category === from) item.category = clean;
    this.save();
    return true;
  }

  /** Deletes the category and every item in it. */
  deleteCategory(type: BudgetItem["type"], name: string) {
    this.items = this.items.filter((i) => !(i.type === type && i.category === name));
    this.categories[type] = this.categories[type].filter((c) => c !== name);
    this.save();
  }

  // Whole budget ------------------------------------------------------------

  clear() {
    this.items = [];
    this.categories = { income: ["Income"], expense: ["Expenses"] };
    this.save();
  }

  reset() {
    this.items = exampleItems();
    this.categories = exampleCategories();
    this.save();
  }

  save() {
    if (typeof localStorage === "undefined") return;
    const data = { items: this.items, categories: this.categories, frequency: this.frequency };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  load() {
    if (typeof localStorage === "undefined") return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.items)) this.items = data.items;
      if (data.categories?.income && data.categories?.expense) this.categories = data.categories;
      if (data.frequency in FREQUENCIES) this.frequency = data.frequency;
    } catch {
      // A corrupt save falls back to the example rather than breaking the page.
    }
  }

  toCsv(): CsvData {
    const rows: (string | number)[][] = [];
    const round = (n: number) => Math.round(n * 100) / 100;

    for (const type of ["income", "expense"] as const) {
      const items = type === "income" ? this.income : this.expenses;
      if (!items.length) continue;
      for (const category of this.categories[type]) {
        for (const i of this.itemsIn(type, category)) {
          rows.push([
            type === "income" ? "Income" : "Expense",
            category,
            i.name,
            i.amount,
            FREQUENCIES[i.frequency].label,
            round(convertToFrequency(i.amount, i.frequency, "monthly")),
            round(convertToFrequency(i.amount, i.frequency, "annually")),
          ]);
        }
      }
      const label = type === "income" ? "Total income" : "Total expenses";
      rows.push([label, "", "", "", "", round(totalOf(items, "monthly")), round(totalOf(items, "annually"))], []);
    }

    const left = (f: FrequencyType) => round(totalOf(this.income, f) - totalOf(this.expenses, f));
    rows.push(["Left over", "", "", "", "", left("monthly"), left("annually")]);

    return { columns: ["Type", "Category", "Item", "Amount", "Frequency", "Per month", "Per year"], rows };
  }
}
