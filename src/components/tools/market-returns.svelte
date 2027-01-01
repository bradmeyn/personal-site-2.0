<script lang="ts">
  import {
    MARKETS,
    FIRST_YEAR,
    LAST_YEAR,
    series,
    between,
    summary,
    buckets,
    type Market,
  } from "@/lib/tools/market-returns";
  import { ANNUAL_RETURNS } from "@/lib/tools/market-returns-data";
  import { money } from "@/lib/tools/format";
  import { downloadCsv, type CsvData } from "@/lib/tools/csv";
  import Segmented from "./segmented.svelte";
  import DataTable from "./data-table.svelte";

  const uid = $props.id();

  // Validated as a pair on the surface colour; identity also carried by sign and position.
  const UP = "#9887ef";
  const DOWN = "#e76624";

  let market = $state<Market>("au");
  let view = $state<"chart" | "table">("chart");
  let hoverYear = $state<number | null>(null);

  const data = $derived(series(market));
  const byYear = $derived(new Map(data.map((y) => [y.year, y.pct])));
  const other = $derived(series(market === "au" ? "intl" : "au"));
  const otherByYear = $derived(new Map(other.map((y) => [y.year, y.pct])));

  // Period: presets plus a custom range.
  const PRESETS = [30, 10, 5, 3];
  let from = $state(LAST_YEAR - 29);
  let to = $state(LAST_YEAR);
  const isPreset = (n: number) => to === LAST_YEAR && from === LAST_YEAR - n + 1;
  const isAll = $derived(from === FIRST_YEAR && to === LAST_YEAR);

  const period = $derived(between(data, from, to));
  const stats = $derived(summary(period));
  const allStats = $derived(summary(data));
  const presetStats = $derived(PRESETS.map((n) => ({ n, s: summary(between(data, LAST_YEAR - n + 1, LAST_YEAR)) })));

  const allYears = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

  const inPeriod = (year: number) => year >= from && year <= to;
  const fmtPct = (n: number, d = 1) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(d)}%`;

  // Distribution ---------------------------------------------------------------
  const cols = $derived(buckets(data));
  const tallest = $derived(Math.max(...cols.map((c) => c.years.length)));
  // How many years landed within 5 points of the long-run average.
  const nearAverage = $derived(data.filter((y) => Math.abs(y.pct - allStats.annualised) <= 5).length);

  // Bar chart ------------------------------------------------------------------
  const W = 720;
  const H = 240;
  const PAD = { l: 40, r: 4, t: 10, b: 24 };
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const Y_MIN = -50;
  const Y_MAX = 60;
  const step = plotW / allYears.length;
  const bx = (year: number) => PAD.l + (year - FIRST_YEAR) * step;
  const by = (pct: number) => PAD.t + ((Y_MAX - Math.max(Math.min(pct, Y_MAX), Y_MIN)) / (Y_MAX - Y_MIN)) * plotH;
  const zero = by(0);
  const yTicks = [-40, -20, 0, 20, 40, 60];

  function onBarMove(e: PointerEvent) {
    const svg = e.currentTarget as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.floor((px - PAD.l) / step);
    hoverYear = i >= 0 && i < allYears.length ? allYears[i] : null;
  }

  const hoverPct = $derived(hoverYear !== null ? byYear.get(hoverYear) : undefined);

  const table = $derived<CsvData>({
    columns: ["Year", "Australian shares", "International shares"],
    rows: [...ANNUAL_RETURNS].reverse().map(([y, a, i]) => [y, `${a.toFixed(1)}%`, `${i.toFixed(1)}%`]),
  });
</script>

<div class="flex flex-wrap items-center justify-between gap-4">
  <Segmented
    label="Market"
    bind:value={market}
    options={[
      { value: "au", label: "Australian shares" },
      { value: "intl", label: "International shares" },
    ]} />
  <p class="text-xs text-faint">Calendar years {FIRST_YEAR}–{LAST_YEAR}, total return in A$</p>
</div>

<!-- Headline periods ---------------------------------------------------------->
<div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
  {#each presetStats as { n, s } (n)}
    <button
      type="button"
      onclick={() => {
        from = LAST_YEAR - n + 1;
        to = LAST_YEAR;
      }}
      aria-pressed={isPreset(n)}
      class="rounded-xl border bg-surface p-4 text-left transition-colors {isPreset(n)
        ? 'border-accent'
        : 'border-line-strong hover:border-white/25'}">
      <span class="block text-xs text-faint">Last {n} years</span>
      <span class="display mt-1 block text-2xl tabular-nums text-fg">{fmtPct(s.annualised)}</span>
      <span class="mt-0.5 block text-[11px] text-faint">a year</span>
    </button>
  {/each}
  <button
    type="button"
    onclick={() => {
      from = FIRST_YEAR;
      to = LAST_YEAR;
    }}
    aria-pressed={isAll}
    class="col-span-2 rounded-xl border bg-surface p-4 text-left transition-colors sm:col-span-1 {isAll
      ? 'border-accent'
      : 'border-line-strong hover:border-white/25'}">
    <span class="block text-xs text-faint">Since {FIRST_YEAR}</span>
    <span class="display mt-1 block text-2xl tabular-nums text-fg">{fmtPct(allStats.annualised)}</span>
    <span class="mt-0.5 block text-[11px] text-faint">a year</span>
  </button>
</div>

<!-- Selected period -------------------------------------------------------------->
<section class="tool-card mt-6" aria-live="polite">
  <div class="flex flex-wrap items-end gap-3">
    <div>
      <label for="{uid}-from" class="field-label">From</label>
      <select id="{uid}-from" class="field h-9 w-28" bind:value={from}>
        {#each allYears.filter((y) => y <= to) as y (y)}<option value={y}>{y}</option>{/each}
      </select>
    </div>
    <div>
      <label for="{uid}-to" class="field-label">To</label>
      <select id="{uid}-to" class="field h-9 w-28" bind:value={to}>
        {#each allYears.filter((y) => y >= from) as y (y)}<option value={y}>{y}</option>{/each}
      </select>
    </div>
    <p class="pb-2 text-xs text-faint">{stats.count} {stats.count === 1 ? "year" : "years"}, {MARKETS[market].label.toLowerCase()}</p>
  </div>

  <dl class="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-5 sm:grid-cols-4">
    <div>
      <dt class="text-xs text-faint">Average a year</dt>
      <dd class="display mt-1 text-2xl tabular-nums text-fg">{fmtPct(stats.annualised)}</dd>
      <dd class="text-[11px] text-faint">compounded</dd>
    </div>
    <div>
      <dt class="text-xs text-faint">$10,000 became</dt>
      <dd class="display mt-1 text-2xl tabular-nums text-fg">{money(10_000 * stats.growth)}</dd>
      <dd class="text-[11px] text-faint">{fmtPct((stats.growth - 1) * 100, 0)} in total</dd>
    </div>
    <div>
      <dt class="text-xs text-faint">Years up</dt>
      <dd class="display mt-1 text-2xl tabular-nums text-fg">{stats.positive}<span class="text-base text-muted">&thinsp;/ {stats.count}</span></dd>
      <dd class="text-[11px] text-faint">{Math.round((stats.positive / stats.count) * 100)}% of years</dd>
    </div>
    <div>
      <dt class="text-xs text-faint">Best / worst</dt>
      <dd class="mt-1 font-mono text-sm tabular-nums text-fg">{fmtPct(stats.best.pct)} <span class="text-faint">in {stats.best.year}</span></dd>
      <dd class="font-mono text-sm tabular-nums text-fg">{fmtPct(stats.worst.pct)} <span class="text-faint">in {stats.worst.year}</span></dd>
    </div>
  </dl>
</section>

<!-- Year by year ----------------------------------------------------------------->
<section class="tool-card mt-6">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h2 class="text-sm font-medium text-fg">Every year</h2>
      <p class="mt-0.5 text-xs text-faint">Selected period in full colour. Hover a bar for both markets.</p>
    </div>
    <div class="flex items-center gap-4">
      <button type="button" class="link text-xs" onclick={() => downloadCsv(table, "market-returns.csv")}>Download CSV</button>
      <Segmented
        label="Year view"
        bind:value={view}
        options={[
          { value: "chart", label: "Chart" },
          { value: "table", label: "Table" },
        ]} />
    </div>
  </div>

  <div class="mt-5">
    {#if view === "table"}
      <DataTable data={table} caption="Calendar-year returns" />
    {:else}
      <div class="relative">
        <svg
          viewBox="0 0 {W} {H}"
          class="w-full touch-none select-none"
          role="img"
          aria-label="{MARKETS[market].label}: yearly returns from {FIRST_YEAR} to {LAST_YEAR}. Best {fmtPct(allStats.best.pct)} in {allStats.best.year}, worst {fmtPct(allStats.worst.pct)} in {allStats.worst.year}."
          onpointermove={onBarMove}
          onpointerleave={() => (hoverYear = null)}>
          {#each yTicks as t (t)}
            <line x1={PAD.l} x2={W - PAD.r} y1={by(t)} y2={by(t)} stroke={t === 0 ? "rgb(255 255 255 / 0.2)" : "rgb(255 255 255 / 0.06)"} />
            <text x={PAD.l - 6} y={by(t) + 4} font-size="10" fill="#879499" text-anchor="end">{t}%</text>
          {/each}
          {#each data as y (y.year)}
            {@const top = y.pct >= 0 ? by(y.pct) : zero}
            {@const h = Math.max(Math.abs(by(y.pct) - zero), 1)}
            <rect
              x={bx(y.year) + 1}
              y={top}
              width={step - 2}
              height={h}
              rx="1.5"
              fill={y.pct >= 0 ? UP : DOWN}
              opacity={hoverYear === y.year ? 1 : inPeriod(y.year) ? 0.9 : 0.22} />
            {#if (y.pct > Y_MAX || y.pct < Y_MIN)}
              <text x={bx(y.year) + step / 2} y={y.pct > 0 ? PAD.t - 1 : H - PAD.b + 9} font-size="8" fill="#a3afb3" text-anchor="middle">▲</text>
            {/if}
          {/each}
          {#each allYears.filter((y) => y % 10 === 0) as y (y)}
            <text x={bx(y) + step / 2} y={H - 6} font-size="10" fill="#879499" text-anchor="middle">{y}</text>
          {/each}
          {#if hoverYear !== null}
            <rect x={bx(hoverYear)} y={PAD.t} width={step} height={plotH} fill="rgb(255 255 255 / 0.05)" />
          {/if}
        </svg>

        {#if hoverYear !== null && hoverPct !== undefined}
          <div
            class="pointer-events-none absolute top-2 z-10 rounded-lg border border-line-strong bg-overlay px-3 py-2 text-xs shadow-xl"
            style="left: {((bx(hoverYear) + step / 2) / W) * 100}%; transform: translateX({hoverYear > (FIRST_YEAR + LAST_YEAR) / 2 ? 'calc(-100% - 10px)' : '10px'})">
            <p class="mb-1 font-medium text-fg">{hoverYear}</p>
            <p class="flex justify-between gap-4 text-muted">{MARKETS[market].short} <span class="font-mono tabular-nums text-fg">{fmtPct(hoverPct)}</span></p>
            <p class="flex justify-between gap-4 text-muted">{MARKETS[market === "au" ? "intl" : "au"].short} <span class="font-mono tabular-nums text-fg">{fmtPct(otherByYear.get(hoverYear) ?? 0)}</span></p>
          </div>
        {/if}
      </div>
    {/if}
  </div>
</section>

<!-- Distribution ------------------------------------------------------------------>
<section class="tool-card mt-6">
  <h2 class="text-sm font-medium text-fg">Years grouped by return</h2>
  <p class="mt-0.5 text-xs text-faint">
    Each block is one year. The long-run average was {fmtPct(allStats.annualised)} a year, yet only {nearAverage} of
    {data.length} years landed within 5 points of it.
  </p>

  <div class="mt-6 overflow-x-auto">
    <div class="flex min-w-[34rem] items-end gap-1 sm:gap-1.5" style="height: {tallest * 22 + 4}px">
      {#each cols as col (col.label)}
        <ul class="flex flex-1 flex-col-reverse gap-0.5" aria-label="{col.label}: {col.years.length} years">
          {#each col.years as y (y.year)}
            <li
              class="flex h-5 cursor-default items-center justify-center rounded-[4px] font-mono text-[10px] font-medium text-bg transition-opacity sm:text-[11px]"
              style="background: {y.pct >= 0 ? UP : DOWN}; opacity: {hoverYear === null || hoverYear === y.year ? 1 : 0.3}"
              title="{y.year}: {fmtPct(y.pct)}"
              onpointerenter={() => (hoverYear = y.year)}
              onpointerleave={() => (hoverYear = null)}>
              {y.year}
            </li>
          {/each}
        </ul>
      {/each}
    </div>
    <div class="mt-2 flex min-w-[34rem] gap-1 border-t border-line pt-2 sm:gap-1.5">
      {#each cols as col (col.label)}
        <div class="flex-1 text-center">
          <p class="text-[10px] leading-tight text-faint">{col.label}</p>
          <p class="mt-0.5 font-mono text-[11px] tabular-nums text-muted">{col.years.length}</p>
        </div>
      {/each}
    </div>
  </div>

  {#if hoverYear !== null && hoverPct !== undefined}
    <p class="mt-3 text-xs text-muted">
      <span class="font-mono text-fg">{hoverYear}</span>: {fmtPct(hoverPct)}
    </p>
  {/if}
</section>

<p class="mt-6 text-xs leading-relaxed text-faint">
  Index returns with dividends reinvested, before fees and tax, in Australian dollars (international shares are
  unhedged, so currency moves are included). Data: <a href="https://insights.vanguard.com.au/static/asset-class/app.html" class="underline decoration-line-strong underline-offset-2 hover:text-fg" rel="noopener">Vanguard Asset Class Tool</a>, supplied by Andex Charts.
  Past performance isn't a guide to future returns. Not financial advice.
</p>
