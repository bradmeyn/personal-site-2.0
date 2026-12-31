<script lang="ts">
  import { FREQUENCIES, type FrequencyType } from "@/lib/tools/frequencies";
  import { calculateCompoundInterest, calculateBandData, buildTableData } from "@/lib/tools/growth";
  import { money, percent } from "@/lib/tools/format";
  import { downloadCsv } from "@/lib/tools/csv";
  import MoneyInput from "./money-input.svelte";
  import FrequencySelect from "./frequency-select.svelte";
  import Segmented from "./segmented.svelte";
  import DataTable from "./data-table.svelte";
  import GrowthChart from "./growth-chart.svelte";

  type Mode = "savings" | "fire";

  const uid = $props.id();

  let mode = $state<Mode>("savings");
  let view = $state<"chart" | "table">("chart");

  let principal = $state(10_000);
  let years = $state(20);
  let contributionAmount = $state(1_000);
  let contributionFrequency = $state<FrequencyType>("monthly");
  let returnRate = $state(0.07);
  let useVolatility = $state(false);
  let volatility = $state(0.15);
  // Bumped to draw a fresh random path without changing any input.
  let rerun = $state(0);

  let savingsGoal = $state(250_000);
  let annualExpenses = $state(60_000);
  let withdrawalRate = $state(0.04);
  let secondaryIncome = $state(0);

  const goal = $derived(
    mode === "fire" ? Math.max(annualExpenses - secondaryIncome, 0) / withdrawalRate : savingsGoal,
  );

  const perYear = $derived(FREQUENCIES[contributionFrequency].value);

  const result = $derived.by(() => {
    void rerun;
    return calculateCompoundInterest(principal, returnRate, years, contributionAmount, perYear, useVolatility ? volatility : 0);
  });

  const band = $derived.by(() => {
    void rerun;
    return useVolatility ? calculateBandData(principal, returnRate, years, contributionAmount, perYear, volatility) : null;
  });

  const yearsToGoal = $derived.by(() => {
    if (goal <= 0) return null;
    if (principal >= goal) return 0;
    const i = result.annualData.findIndex((d) => d.endingValue >= goal);
    return i === -1 ? null : i + 1;
  });

  const table = $derived(buildTableData(result.annualData, useVolatility));
</script>

<div class="grid gap-6 lg:grid-cols-[20rem_1fr]">
  <!-- Inputs -->
  <form class="tool-card space-y-5 self-start" onsubmit={(e) => e.preventDefault()}>
    <div class="flex items-center justify-between">
      <h2 class="text-sm font-medium text-fg">Inputs</h2>
      <Segmented
        label="Calculator mode"
        bind:value={mode}
        options={[
          { value: "savings", label: "Savings" },
          { value: "fire", label: "FIRE" },
        ]} />
    </div>

    <div>
      <label for="{uid}-principal" class="field-label">Starting balance</label>
      <MoneyInput id="{uid}-principal" bind:value={principal} />
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div>
        <label for="{uid}-contrib" class="field-label">Contribution</label>
        <MoneyInput id="{uid}-contrib" bind:value={contributionAmount} />
      </div>
      <div>
        <label for="{uid}-freq" class="field-label">Every</label>
        <FrequencySelect id="{uid}-freq" bind:value={contributionFrequency} />
      </div>
    </div>

    <div>
      <div class="flex items-baseline justify-between">
        <label for="{uid}-return" class="field-label">Return per year</label>
        <span class="font-mono text-xs tabular-nums text-fg">{percent(returnRate)}</span>
      </div>
      <input id="{uid}-return" type="range" class="range" min="0" max="0.15" step="0.005" bind:value={returnRate} />
    </div>

    <div>
      <div class="flex items-baseline justify-between">
        <label for="{uid}-years" class="field-label">Years invested</label>
        <span class="font-mono text-xs tabular-nums text-fg">{years}</span>
      </div>
      <input id="{uid}-years" type="range" class="range" min="1" max="60" step="1" bind:value={years} />
    </div>

    <hr class="border-line" />

    {#if mode === "savings"}
      <div>
        <label for="{uid}-goal" class="field-label">Savings goal</label>
        <MoneyInput id="{uid}-goal" bind:value={savingsGoal} />
      </div>
    {:else}
      <div>
        <label for="{uid}-expenses" class="field-label">Yearly expenses in retirement</label>
        <MoneyInput id="{uid}-expenses" bind:value={annualExpenses} />
      </div>
      <div>
        <label for="{uid}-other" class="field-label">Other yearly income (optional)</label>
        <MoneyInput id="{uid}-other" bind:value={secondaryIncome} />
      </div>
      <div>
        <div class="flex items-baseline justify-between">
          <label for="{uid}-swr" class="field-label">Withdrawal rate</label>
          <span class="font-mono text-xs tabular-nums text-fg">{percent(withdrawalRate, 2)}</span>
        </div>
        <input id="{uid}-swr" type="range" class="range" min="0.02" max="0.1" step="0.0025" bind:value={withdrawalRate} />
        <p class="mt-1.5 text-xs text-faint">4% is the classic rule of thumb.</p>
      </div>
    {/if}

    <hr class="border-line" />

    <label class="flex cursor-pointer items-start gap-3">
      <input type="checkbox" class="check mt-0.5" bind:checked={useVolatility} />
      <span>
        <span class="block text-sm text-fg">Simulate market swings</span>
        <span class="block text-xs text-faint">Random yearly returns, plus a band from 200 simulations.</span>
      </span>
    </label>

    {#if useVolatility}
      <div>
        <div class="flex items-baseline justify-between">
          <label for="{uid}-vol" class="field-label">Volatility (std dev)</label>
          <span class="font-mono text-xs tabular-nums text-fg">{percent(volatility, 0)}</span>
        </div>
        <input id="{uid}-vol" type="range" class="range" min="0.05" max="0.4" step="0.01" bind:value={volatility} />
        <button type="button" class="button-ghost mt-3 w-full justify-center !py-1.5 text-xs" onclick={() => rerun++}>
          Run another simulation
        </button>
      </div>
    {/if}
  </form>

  <!-- Results -->
  <section class="tool-card min-w-0" aria-live="polite">
    <div class="grid gap-x-8 gap-y-5 sm:grid-cols-[auto_1fr]">
      <div>
        <p class="text-xs text-faint">Balance after {years} years</p>
        <p class="display mt-1 text-3xl tabular-nums text-fg sm:text-4xl">{money(result.totalValue)}</p>
      </div>
      <div class="sm:border-l sm:border-line sm:pl-8">
        <p class="text-xs text-faint">{mode === "fire" ? "Time to financial independence" : "Time to goal"}</p>
        {#if yearsToGoal !== null}
          <p class="display mt-1 text-3xl tabular-nums text-sage sm:text-4xl">
            {yearsToGoal} <span class="text-base text-muted">{yearsToGoal === 1 ? "year" : "years"}</span>
          </p>
          <p class="mt-0.5 text-xs text-faint">Around {new Date().getFullYear() + yearsToGoal}</p>
        {:else}
          <p class="display mt-1 text-xl text-muted">Not within {years} years</p>
        {/if}
      </div>
    </div>

    <dl class="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-5 sm:grid-cols-4">
      <div>
        <dt class="text-xs text-faint">{mode === "fire" ? "FIRE number" : "Goal"}</dt>
        <dd class="mt-1 font-mono text-sm tabular-nums text-fg">{money(goal)}</dd>
      </div>
      <div>
        <dt class="text-xs text-faint">Starting balance</dt>
        <dd class="mt-1 font-mono text-sm tabular-nums text-fg">{money(principal)}</dd>
      </div>
      <div>
        <dt class="text-xs text-faint">Contributions</dt>
        <dd class="mt-1 font-mono text-sm tabular-nums text-fg">{money(result.totalContributions)}</dd>
      </div>
      <div>
        <dt class="text-xs text-faint">Investment growth</dt>
        <dd class="mt-1 font-mono text-sm tabular-nums text-fg">{money(result.totalInterest)}</dd>
      </div>
    </dl>

    <div class="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
      <Segmented
        label="Results view"
        bind:value={view}
        options={[
          { value: "chart", label: "Chart" },
          { value: "table", label: "Table" },
        ]} />
      <button type="button" class="link text-xs" onclick={() => downloadCsv(table, "savings-projection.csv")}>
        Download CSV
      </button>
    </div>

    <div class="mt-5">
      {#if result.annualData.length === 0}
        <p class="text-sm text-muted">Enter a starting balance or contribution to see a projection.</p>
      {:else if view === "chart"}
        <GrowthChart data={result.annualData} {principal} {goal} {band} />
      {:else}
        <DataTable data={table} caption="Year-by-year projection" />
      {/if}
    </div>

    <p class="mt-5 text-xs leading-relaxed text-faint">
      Illustrative only. Contributions are added at the end of each year, returns compound yearly, and there's no
      tax, fees or inflation. Not financial advice.
    </p>
  </section>
</div>
