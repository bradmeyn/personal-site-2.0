<script lang="ts" generics="T extends string">
  // Two or three mutually exclusive options, as a radio group that looks like a pill switch.
  let {
    value = $bindable(),
    options,
    label,
  }: { value: T; options: { value: T; label: string }[]; label: string } = $props();
</script>

<div role="radiogroup" aria-label={label} class="inline-flex rounded-full border border-line-strong p-0.5 text-xs font-medium">
  {#each options as opt (opt.value)}
    <button
      type="button"
      role="radio"
      aria-checked={value === opt.value}
      onclick={() => (value = opt.value)}
      class="rounded-full px-3 py-1.5 transition-colors {value === opt.value
        ? 'bg-fg text-bg'
        : 'text-muted hover:text-fg'}">
      {opt.label}
    </button>
  {/each}
</div>
