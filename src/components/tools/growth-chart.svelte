<script lang="ts">
  import type { AnnualData } from "@/lib/tools/growth";
  import { money, shortMoney } from "@/lib/tools/format";

  let {
    data,
    principal,
    goal,
    band = null,
  }: {
    data: AnnualData[];
    principal: number;
    goal: number;
    band?: { year: number; low: number; high: number }[] | null;
  } = $props();

  const uid = $props.id();
  const W = 640;
  const H = 260;
  const PAD = { l: 52, r: 12, t: 12, b: 26 };
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;

  // Year 0 is the starting balance, so every line begins at the left edge.
  const points = $derived([{ year: 0, value: principal }, ...data.map((d) => ({ year: d.year, value: d.endingValue }))]);
  const bandPts = $derived(band ? [{ year: 0, low: principal, high: principal }, ...band] : null);
  const years = $derived(Math.max(points.length - 1, 1));

  const yMax = $derived.by(() => {
    const top = Math.max(goal > 0 ? goal : 0, ...points.map((p) => p.value), ...(bandPts?.map((b) => b.high) ?? [0]));
    return niceCeil(top || 1);
  });

  function niceCeil(n: number) {
    const mag = 10 ** Math.floor(Math.log10(n));
    const step = [1, 2, 2.5, 5, 10].find((s) => s * mag >= n / 1.0001) ?? 10;
    return step * mag;
  }

  const x = (year: number) => PAD.l + (year / years) * plotW;
  const y = (v: number) => PAD.t + plotH - (Math.min(v, yMax) / yMax) * plotH;
  const path = (pts: { year: number; v: number }[]) =>
    pts.map((p, i) => `${i ? "L" : "M"}${x(p.year).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");

  const valueLine = $derived(path(points.map((p) => ({ year: p.year, v: p.value }))));
  const bandArea = $derived(
    bandPts
      ? path(bandPts.map((b) => ({ year: b.year, v: b.high }))) +
          " " +
          [...bandPts]
            .reverse()
            .map((b) => `L${x(b.year).toFixed(1)},${y(b.low).toFixed(1)}`)
            .join(" ") +
          " Z"
      : "",
  );

  const yTicks = $derived([0.25, 0.5, 0.75, 1].map((f) => f * yMax));
  const xTicks = $derived.by(() => {
    const step = years <= 10 ? 2 : years <= 30 ? 5 : years <= 60 ? 10 : 20;
    const t: number[] = [];
    for (let i = 0; i <= years; i += step) t.push(i);
    return t;
  });

  // Hover: snap to the nearest year.
  let hover = $state<number | null>(null);
  function onMove(e: PointerEvent) {
    const svg = e.currentTarget as SVGSVGElement;
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    hover = Math.round(Math.min(Math.max((px - PAD.l) / plotW, 0), 1) * years);
  }
  const hp = $derived(hover !== null ? points[hover] : null);
  const hb = $derived(hover !== null && bandPts ? bandPts[hover] : null);
</script>

<div class="relative">
  <ul class="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
    <li class="flex items-center gap-2"><span class="h-0.5 w-4 rounded bg-accent"></span>Balance</li>
    {#if goal > 0}
      <li class="flex items-center gap-2"><span class="h-0 w-4 border-t-2 border-dashed border-sage"></span>Goal</li>
    {/if}
    {#if band}
      <li class="flex items-center gap-2"><span class="h-2.5 w-4 rounded-sm bg-accent/20"></span>10th–90th percentile</li>
    {/if}
  </ul>

  <svg
    viewBox="0 0 {W} {H}"
    class="w-full touch-none select-none"
    role="img"
    aria-label="Balance grows from {money(principal)} to {money(points.at(-1)?.value ?? 0)} over {years} years."
    onpointermove={onMove}
    onpointerleave={() => (hover = null)}>
    <defs>
      <linearGradient id="{uid}-fill" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stop-color="var(--color-accent)" stop-opacity="0.18" />
        <stop offset="100%" stop-color="var(--color-accent)" stop-opacity="0" />
      </linearGradient>
    </defs>

    {#each yTicks as t (t)}
      <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="rgb(255 255 255 / 0.06)" />
      <text x={PAD.l - 8} y={y(t) + 4} font-size="11" fill="#879499" text-anchor="end">{shortMoney(t)}</text>
    {/each}
    <line x1={PAD.l} x2={W - PAD.r} y1={PAD.t + plotH} y2={PAD.t + plotH} stroke="rgb(255 255 255 / 0.12)" />
    {#each xTicks as t (t)}
      <text x={x(t)} y={H - 6} font-size="11" fill="#879499" text-anchor={t === years ? "end" : t === 0 ? "start" : "middle"}>{t === 0 ? "Now" : `Yr ${t}`}</text>
    {/each}

    {#if bandArea}
      <path d={bandArea} fill="var(--color-accent)" fill-opacity="0.14" />
    {:else}
      <path d="{valueLine} L{x(years)},{PAD.t + plotH} L{x(0)},{PAD.t + plotH} Z" fill="url(#{uid}-fill)" />
    {/if}

    {#if goal > 0 && goal <= yMax}
      <line x1={PAD.l} x2={W - PAD.r} y1={y(goal)} y2={y(goal)} stroke="var(--color-sage)" stroke-width="1.5" stroke-dasharray="6 5" />
    {/if}

    <path d={valueLine} fill="none" stroke="var(--color-accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />

    {#if hp}
      <line x1={x(hp.year)} x2={x(hp.year)} y1={PAD.t} y2={PAD.t + plotH} stroke="rgb(255 255 255 / 0.25)" />
      <circle cx={x(hp.year)} cy={y(hp.value)} r="4.5" fill="var(--color-accent)" stroke="var(--color-surface)" stroke-width="2" />
    {/if}
  </svg>

  {#if hp}
    <div
      class="pointer-events-none absolute top-8 z-10 min-w-40 rounded-lg border border-line-strong bg-overlay px-3 py-2 text-xs shadow-xl"
      style="left: {(x(hp.year) / W) * 100}%; transform: translateX({hp.year > years / 2 ? 'calc(-100% - 12px)' : '12px'})">
      <p class="mb-1 font-medium text-fg">{hp.year === 0 ? "Today" : `Year ${hp.year}`}</p>
      <p class="flex justify-between gap-4 text-muted">Balance <span class="tabular-nums text-fg">{money(hp.value)}</span></p>
      {#if hb}
        <p class="flex justify-between gap-4 text-muted">90th pct <span class="tabular-nums text-fg">{money(hb.high)}</span></p>
        <p class="flex justify-between gap-4 text-muted">10th pct <span class="tabular-nums text-fg">{money(hb.low)}</span></p>
      {/if}
      {#if goal > 0}
        <p class="flex justify-between gap-4 text-muted">Goal <span class="tabular-nums text-fg">{money(goal)}</span></p>
      {/if}
    </div>
  {/if}
</div>
