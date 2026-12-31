<script lang="ts">
  import { onMount } from "svelte";
  import { Budget } from "@/lib/tools/budget.svelte";
  import { FREQUENCIES } from "@/lib/tools/frequencies";
  import { money, percent } from "@/lib/tools/format";
  import { downloadCsv } from "@/lib/tools/csv";
  import FrequencySelect from "./frequency-select.svelte";
  import BudgetSection from "./budget-section.svelte";

  const uid = $props.id();
  const budget = new Budget();

  onMount(() => budget.load());

  let confirm = $state<"reset" | "clear" | null>(null);

  const per = $derived(FREQUENCIES[budget.frequency].singular);
  const maxCategory = $derived(budget.expenseByCategory[0]?.total ?? 0);
  const savingsRate = $derived(budget.totalIncome > 0 ? budget.leftOver / budget.totalIncome : 0);

  function today() {
    return new Date().toISOString().slice(0, 10);
  }
</script>

<div class="flex flex-wrap items-end justify-between gap-4">
  <div class="w-44">
    <label for="{uid}-freq" class="field-label">Show totals per</label>
    <FrequencySelect id="{uid}-freq" bind:value={budget.frequency} onchange={() => budget.save()} />
  </div>

  <div class="flex flex-wrap items-center gap-4 text-xs">
    {#if confirm}
      <span class="text-muted">
        {confirm === "reset" ? "Replace your budget with the example?" : "Delete every item and category?"}
      </span>
      <button
        type="button"
        class="font-medium text-fg hover:text-accent"
        onclick={() => {
          if (confirm === "reset") budget.reset();
          else budget.clear();
          confirm = null;
        }}>
        Yes, {confirm}
      </button>
      <button type="button" class="link" onclick={() => (confirm = null)}>Cancel</button>
    {:else}
      <button type="button" class="link" onclick={() => downloadCsv(budget.toCsv(), `budget-${today()}.csv`)}>Download CSV</button>
      <button type="button" class="link" onclick={() => (confirm = "reset")}>Load example</button>
      <button type="button" class="link" onclick={() => (confirm = "clear")}>Start blank</button>
    {/if}
  </div>
</div>

<div class="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
  <div class="min-w-0 space-y-6">
    <BudgetSection {budget} type="income" />
    <BudgetSection {budget} type="expense" />
  </div>

  <aside class="space-y-6 lg:sticky lg:top-20 lg:self-start">
    <section class="tool-card" aria-live="polite">
      <h2 class="text-sm font-medium text-fg">Summary</h2>
      <dl class="mt-4 space-y-2 text-sm">
        <div class="flex justify-between gap-3">
          <dt class="text-muted">Income</dt>
          <dd class="font-mono tabular-nums text-fg">{money(budget.totalIncome)}</dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-muted">Expenses</dt>
          <dd class="font-mono tabular-nums text-fg">−{money(budget.totalExpenses)}</dd>
        </div>
      </dl>
      <div class="mt-4 border-t border-line pt-4">
        <p class="text-xs text-faint">{budget.leftOver < 0 ? "Over budget" : "Left over"} per {per}</p>
        <p class="display mt-1 text-3xl tabular-nums {budget.leftOver < 0 ? 'text-embark' : 'text-sage'}">
          {budget.leftOver < 0 ? "−" : ""}{money(Math.abs(budget.leftOver))}
        </p>
        {#if budget.totalIncome > 0 && budget.leftOver >= 0}
          <p class="mt-1 text-xs text-faint">{percent(savingsRate, 0)} of income unallocated</p>
        {/if}
      </div>
    </section>

    {#if budget.expenseByCategory.length}
      <section class="tool-card">
        <h2 class="text-sm font-medium text-fg">Spending by category</h2>
        <ul class="mt-4 space-y-3">
          {#each budget.expenseByCategory as c (c.category)}
            <li>
              <div class="flex items-baseline justify-between gap-3 text-xs">
                <span class="truncate text-muted">{c.category}</span>
                <span class="shrink-0 tabular-nums">
                  <span class="text-faint">{percent(c.total / budget.totalExpenses, 0)}</span>
                  <span class="ml-2 font-mono text-fg">{money(c.total)}</span>
                </span>
              </div>
              <div class="mt-1.5 h-1.5 rounded-full bg-raised">
                <div class="h-full rounded-full bg-accent transition-[width] duration-200" style="width: {(c.total / maxCategory) * 100}%"></div>
              </div>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <p class="px-1 text-xs leading-relaxed text-faint">
      Your budget saves in this browser as you type. Nothing is sent anywhere.
    </p>
  </aside>
</div>
