<script lang="ts">
  import { FREQUENCIES, type FrequencyType } from "@/lib/tools/frequencies";
  import { calculatePersonalTax, CURRENT_FINANCIAL_YEAR, INCOME_TAX_BRACKETS, type TaxResult } from "@/lib/tools/tax-rates";
  import { money, percent, shortMoney } from "@/lib/tools/format";
  import { downloadCsv, type CsvData } from "@/lib/tools/csv";
  import MoneyInput from "./money-input.svelte";
  import FrequencySelect from "./frequency-select.svelte";
  import Segmented from "./segmented.svelte";
  import DataTable from "./data-table.svelte";

  const uid = $props.id();

  let income = $state(100_000);
  let incomeFrequency = $state<FrequencyType>("annually");
  let deductions = $state(0);
  let hasInsurance = $state(false);
  let hasHelpDebt = $state(false);
  let view = $state<"chart" | "table">("chart");

  const EMPTY: TaxResult = {
    taxableIncome: 0,
    incomeTax: 0,
    lowIncomeOffset: 0,
    medicareLevy: 0,
    medicareLevySurcharge: 0,
    helpRepayment: 0,
    totalTax: 0,
  };

  const annualIncome = $derived(income * FREQUENCIES[incomeFrequency].value);
  const result = $derived(annualIncome > 0 ? calculatePersonalTax(annualIncome, deductions, hasInsurance, hasHelpDebt) : EMPTY);
  const takeHome = $derived(Math.max(0, annualIncome - result.totalTax));
  const effectiveRate = $derived(annualIncome > 0 ? result.totalTax / annualIncome : 0);

  // Where each dollar of gross income goes. Colours validated as an adjacent
  // categorical set on the surface colour (see the dataviz palette check).
  const parts = $derived(
    [
      { label: "Take-home pay", value: takeHome, color: "#9887ef" },
      { label: "Income tax", value: result.incomeTax, color: "#e76624" },
      { label: "Medicare levy", value: result.medicareLevy, color: "#00a888" },
      { label: "Medicare levy surcharge", value: result.medicareLevySurcharge, color: "#d28e05" },
      { label: "HELP repayment", value: result.helpRepayment, color: "#e24d8b" },
    ].filter((p) => p.value > 0),
  );

  // Bracket bar, capped so the top bracket doesn't swallow the scale.
  const CAP = 250_000;
  const brackets = INCOME_TAX_BRACKETS.map((b) => ({
    from: b.min === 0 ? 0 : b.min - 1,
    to: Math.min(b.max, CAP),
    rate: b.rate,
  }));
  const activeBracket = $derived(
    result.taxableIncome <= 0 ? -1 : brackets.findIndex((b) => result.taxableIncome <= b.to || b.to === CAP),
  );
  const fill = (b: (typeof brackets)[number]) =>
    Math.min(Math.max((result.taxableIncome - b.from) / (b.to - b.from), 0), 1);

  const periods: FrequencyType[] = ["monthly", "fortnightly", "weekly"];

  const table = $derived<CsvData>({
    columns: ["Item", "Per year", "Per month", "Per fortnight", "Per week"],
    rows: [
      ["Gross income", annualIncome],
      ["Deductions", deductions],
      ["Taxable income", result.taxableIncome],
      ["Income tax (after offset)", result.incomeTax],
      ["Low income tax offset", result.lowIncomeOffset],
      ["Medicare levy", result.medicareLevy],
      ...(result.medicareLevySurcharge > 0 ? [["Medicare levy surcharge", result.medicareLevySurcharge] as const] : []),
      ...(result.helpRepayment > 0 ? [["HELP repayment", result.helpRepayment] as const] : []),
      ["Total tax", result.totalTax],
      ["Take-home pay", takeHome],
    ].map(([label, v]) => [label, money(v), money(v / 12), money(v / 26), money(v / 52)]),
  });
</script>

<div class="grid gap-6 lg:grid-cols-[20rem_1fr]">
  <form class="tool-card space-y-5 self-start" onsubmit={(e) => e.preventDefault()}>
    <h2 class="text-sm font-medium text-fg">Inputs</h2>

    <div class="grid grid-cols-2 gap-3">
      <div>
        <label for="{uid}-income" class="field-label">Income before tax</label>
        <MoneyInput id="{uid}-income" bind:value={income} />
      </div>
      <div>
        <label for="{uid}-freq" class="field-label">Per</label>
        <FrequencySelect id="{uid}-freq" bind:value={incomeFrequency} />
      </div>
    </div>

    <div>
      <label for="{uid}-deductions" class="field-label">Deductions per year</label>
      <MoneyInput id="{uid}-deductions" bind:value={deductions} />
    </div>

    <hr class="border-line" />

    <label class="flex cursor-pointer items-start gap-3">
      <input type="checkbox" class="check mt-0.5" bind:checked={hasInsurance} />
      <span>
        <span class="block text-sm text-fg">Private hospital cover</span>
        <span class="block text-xs text-faint">Exempts you from the Medicare levy surcharge.</span>
      </span>
    </label>

    <label class="flex cursor-pointer items-start gap-3">
      <input type="checkbox" class="check mt-0.5" bind:checked={hasHelpDebt} />
      <span>
        <span class="block text-sm text-fg">HELP / HECS debt</span>
        <span class="block text-xs text-faint">Adds the compulsory repayment.</span>
      </span>
    </label>
  </form>

  <section class="tool-card min-w-0" aria-live="polite">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p class="text-xs text-faint">Take-home pay</p>
        <p class="display mt-1 text-3xl tabular-nums text-fg sm:text-4xl">
          {money(takeHome)} <span class="text-base text-muted">/ year</span>
        </p>
        <p class="mt-1.5 flex flex-wrap gap-x-4 text-xs tabular-nums text-faint">
          {#each periods as p (p)}
            <span>{money(takeHome / FREQUENCIES[p].value)} / {FREQUENCIES[p].singular}</span>
          {/each}
        </p>
      </div>
      <span class="rounded-full border border-line-strong px-2.5 py-1 font-mono text-[11px] text-muted">
        {CURRENT_FINANCIAL_YEAR}
      </span>
    </div>

    <dl class="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-5">
      <div>
        <dt class="text-xs text-faint">Taxable income</dt>
        <dd class="mt-1 font-mono text-sm tabular-nums text-fg">{money(result.taxableIncome)}</dd>
      </div>
      <div>
        <dt class="text-xs text-faint">Total tax</dt>
        <dd class="mt-1 font-mono text-sm tabular-nums text-fg">{money(result.totalTax)}</dd>
      </div>
      <div>
        <dt class="text-xs text-faint">Effective rate</dt>
        <dd class="mt-1 font-mono text-sm tabular-nums text-fg">{percent(effectiveRate)}</dd>
      </div>
    </dl>

    <!-- Tax brackets -->
    <div class="mt-6 border-t border-line pt-5">
      <div class="mb-2 flex items-baseline justify-between text-xs">
        <span class="text-faint">Marginal tax brackets{result.taxableIncome > CAP ? " (scale capped at $250K)" : ""}</span>
        {#if activeBracket >= 0}
          <span class="text-fg">You're in the <span class="font-mono">{percent(brackets[activeBracket].rate, 0)}</span> bracket</span>
        {/if}
      </div>
      <div class="flex h-2.5 gap-0.5">
        {#each brackets as b, i (b.from)}
          <div
            class="h-full overflow-hidden rounded-sm bg-raised"
            style="width: {((b.to - b.from) / CAP) * 100}%"
            title="{percent(b.rate, 0)}: {money(b.from)} to {b.to === CAP ? 'above' : money(b.to)}">
            <div
              class="h-full rounded-sm transition-[width] duration-200 {i === activeBracket ? 'bg-accent' : 'bg-accent/40'}"
              style="width: {fill(b) * 100}%">
            </div>
          </div>
        {/each}
      </div>
      <div class="mt-1.5 flex gap-0.5 text-[10px] tabular-nums">
        {#each brackets as b, i (b.from)}
          <div class="truncate" style="width: {((b.to - b.from) / CAP) * 100}%">
            <span class={i === activeBracket ? "font-medium text-fg" : "text-faint"}>{percent(b.rate, 0)}</span>
            {#if i > 0}<span class="hidden text-faint sm:inline"> · {shortMoney(b.from)}</span>{/if}
          </div>
        {/each}
      </div>
    </div>

    <div class="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
      <Segmented
        label="Results view"
        bind:value={view}
        options={[
          { value: "chart", label: "Breakdown" },
          { value: "table", label: "Table" },
        ]} />
      <button type="button" class="link text-xs" onclick={() => downloadCsv(table, "income-tax.csv")}>Download CSV</button>
    </div>

    <div class="mt-5">
      {#if annualIncome <= 0}
        <p class="text-sm text-muted">Enter your income to see a breakdown.</p>
      {:else if view === "chart"}
        <p class="mb-2 text-xs text-faint">Where each dollar of {money(annualIncome)} goes</p>
        <div class="flex h-4 gap-0.5" role="img" aria-label={parts.map((p) => `${p.label} ${money(p.value)}`).join(", ")}>
          {#each parts as p (p.label)}
            <div
              class="h-full rounded-[4px] transition-[width] duration-200"
              style="width: {(p.value / annualIncome) * 100}%; background: {p.color}"
              title="{p.label}: {money(p.value)}">
            </div>
          {/each}
        </div>
        <ul class="mt-4">
          {#each parts as p (p.label)}
            <li class="flex items-baseline justify-between gap-3 border-b border-line py-2 text-sm last:border-0">
              <span class="flex items-center gap-2 text-muted">
                <span class="size-2.5 shrink-0 rounded-full" style="background: {p.color}"></span>{p.label}
              </span>
              <span class="flex items-baseline gap-3 tabular-nums">
                <span class="text-xs text-faint">{percent(p.value / annualIncome)}</span>
                <span class="font-mono text-fg">{money(p.value)}</span>
              </span>
            </li>
          {/each}
        </ul>
      {:else}
        <DataTable data={table} caption="Income tax breakdown" />
      {/if}
    </div>

    <p class="mt-5 text-xs leading-relaxed text-faint">
      An estimate for a single Australian resident using {CURRENT_FINANCIAL_YEAR} ATO rates (Medicare levy low-income
      thresholds are 2025–26, the latest published). Taxable income stands in for MLS and HELP repayment income, and
      it leaves out other offsets, family thresholds and super. Not tax advice.
    </p>
  </section>
</div>
