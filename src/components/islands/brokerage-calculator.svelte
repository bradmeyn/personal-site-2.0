<script lang="ts">
  // Brokerage for any trade size, on each platform, sorted cheapest first.
  import { PLATFORMS, type Side } from "@/lib/tools/brokerage";
  import MoneyInput from "@/components/tools/money-input.svelte";
  import Segmented from "@/components/tools/segmented.svelte";

  type Mode = Side | "both";

  const uid = $props.id();
  let amount = $state(2_000);
  let mode = $state<Mode>("buy");
  let monthly = $state(false);

  const rows = $derived(
    PLATFORMS.map((p) => {
      const fee = mode === "both" ? p.fee(amount, "buy") + p.fee(amount, "sell") : p.fee(amount, mode);
      return { p, fee };
    }).sort((a, b) => a.fee - b.fee || a.p.name.localeCompare(b.p.name)),
  );
  const max = $derived(Math.max(...rows.map((r) => r.fee), 0.01));
  const times = $derived(monthly ? 12 : 1);

  const dollars = (n: number) =>
    n === 0 ? "$0" : n.toLocaleString("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: n < 100 ? 2 : 0, maximumFractionDigits: n < 100 ? 2 : 0 });
  const pct = (fee: number) => (amount > 0 ? `${((fee / amount) * 100).toFixed(2)}%` : "–");
</script>

<figure class="not-prose my-10 rounded-xl border border-line-strong bg-surface p-5 sm:p-7">
  <div class="grid gap-4 sm:grid-cols-[12rem_1fr] sm:items-end">
    <div>
      <label for="{uid}-amount" class="field-label">Trade amount</label>
      <MoneyInput id="{uid}-amount" bind:value={amount} />
    </div>
    <div class="flex flex-wrap items-center gap-x-5 gap-y-3">
      <Segmented
        label="Trade type"
        bind:value={mode}
        options={[
          { value: "buy", label: "Buy" },
          { value: "sell", label: "Sell" },
          { value: "both", label: "Buy + sell" },
        ]} />
      <label class="flex cursor-pointer items-center gap-2 text-sm text-muted">
        <input type="checkbox" class="check" bind:checked={monthly} />
        Every month for a year
      </label>
    </div>
  </div>

  <ul class="mt-6 space-y-3" aria-live="polite">
    {#each rows as { p, fee } (p.id)}
      <li>
        <div class="flex items-baseline justify-between gap-4">
          <p class="min-w-0 truncate text-sm text-fg">
            {p.name}
            <span class="ml-1.5 text-[11px] text-faint">{p.chess ? "CHESS" : "Custodial"}</span>
          </p>
          <p class="shrink-0 tabular-nums">
            <span class="font-mono text-sm text-fg">{dollars(fee * times)}</span>
            <span class="ml-1.5 inline-block w-11 text-right text-[11px] text-faint">{pct(fee)}</span>
          </p>
        </div>
        <div class="mt-1.5 h-1.5 rounded-full bg-raised">
          <div
            class="h-full rounded-full bg-accent transition-[width] duration-200"
            style="width: {fee === 0 ? 0 : Math.max((fee / max) * 100, 1.5)}%">
          </div>
        </div>
      </li>
    {/each}
  </ul>

  <figcaption class="mt-5 text-xs leading-relaxed text-faint">
    {monthly ? "Total brokerage for 12 trades of this size; the percentage is per trade." : "Brokerage for one trade; the percentage is of the trade amount."}
    Vanguard is for Vanguard ETFs; CMC's free buy is the first buy of an ETF each day, up to $1,000.
  </figcaption>
</figure>
