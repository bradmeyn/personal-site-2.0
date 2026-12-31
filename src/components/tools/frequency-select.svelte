<script lang="ts">
  import { FREQUENCIES, FREQUENCY_KEYS, type FrequencyType } from "@/lib/tools/frequencies";
  import type { HTMLSelectAttributes } from "svelte/elements";

  let {
    value = $bindable("monthly"),
    onchange,
    class: className = "",
    ...rest
  }: Omit<HTMLSelectAttributes, "value" | "onchange"> & {
    value?: FrequencyType;
    onchange?: (value: FrequencyType) => void;
  } = $props();
</script>

<select
  {...rest}
  class="field {className}"
  bind:value
  onchange={() => onchange?.(value)}>
  {#each FREQUENCY_KEYS as key (key)}
    <option value={key}>{FREQUENCIES[key].label}</option>
  {/each}
</select>
