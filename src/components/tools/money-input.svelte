<script lang="ts">
  // A dollar field that shows "12,500" at rest and the bare number while typing.
  import type { HTMLInputAttributes } from "svelte/elements";

  let {
    value = $bindable(0),
    onchange,
    class: className = "",
    ...rest
  }: Omit<HTMLInputAttributes, "value" | "onchange"> & {
    value?: number;
    onchange?: (value: number) => void;
  } = $props();

  let focused = $state(false);
  let draft = $state("");

  const display = $derived(
    focused ? draft : value ? value.toLocaleString("en-AU", { maximumFractionDigits: 2 }) : "0",
  );

  function commit(raw: string) {
    const n = parseFloat(raw.replace(/[^0-9.]/g, ""));
    value = Number.isFinite(n) ? n : 0;
    onchange?.(value);
  }
</script>

<div class="relative">
  <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-faint">$</span>
  <input
    {...rest}
    type="text"
    inputmode="decimal"
    autocomplete="off"
    class="field pl-6 {className}"
    value={display}
    onfocus={(e) => {
      focused = true;
      draft = value ? String(value) : "";
      requestAnimationFrame(() => e.currentTarget?.select());
    }}
    oninput={(e) => {
      draft = e.currentTarget.value;
      commit(draft);
    }}
    onblur={() => (focused = false)}
    onkeydown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
</div>
