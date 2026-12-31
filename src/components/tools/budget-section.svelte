<script lang="ts">
  import { tick } from "svelte";
  import { FREQUENCIES, convertToFrequency } from "@/lib/tools/frequencies";
  import { totalOf, type Budget, type BudgetItem } from "@/lib/tools/budget.svelte";
  import { money } from "@/lib/tools/format";
  import MoneyInput from "./money-input.svelte";
  import FrequencySelect from "./frequency-select.svelte";

  let { budget, type }: { budget: Budget; type: BudgetItem["type"] } = $props();

  const uid = $props.id();
  const title = type === "income" ? "Income" : "Expenses";
  const total = $derived(type === "income" ? budget.totalIncome : budget.totalExpenses);
  const per = $derived(FREQUENCIES[budget.frequency].singular);

  let renaming = $state<string | null>(null);
  let renameDraft = $state("");
  let confirmDelete = $state<string | null>(null);
  let newCategory = $state("");
  let newCategoryError = $state("");

  const rowId = (id: string) => `${uid}-item-${id}`;

  async function addItem(category: string) {
    const id = budget.addItem(type, category);
    await tick();
    document.getElementById(rowId(id))?.focus();
  }

  async function startRename(category: string) {
    renaming = category;
    renameDraft = category;
    await tick();
    (document.getElementById(`${uid}-rename`) as HTMLInputElement | null)?.select();
  }

  function finishRename() {
    if (renaming) budget.renameCategory(type, renaming, renameDraft);
    renaming = null;
  }

  function addCategory(e: SubmitEvent) {
    e.preventDefault();
    if (budget.addCategory(type, newCategory)) {
      newCategory = "";
      newCategoryError = "";
    } else {
      newCategoryError = newCategory.trim() ? "That category already exists." : "";
    }
  }
</script>

<section class="tool-card" aria-labelledby="{uid}-title">
  <header class="flex items-baseline justify-between gap-4 border-b border-line pb-4">
    <h2 id="{uid}-title" class="display text-lg text-fg">{title}</h2>
    <p class="font-mono text-lg tabular-nums text-fg">
      {money(total)} <span class="font-sans text-sm text-faint">/ {per}</span>
    </p>
  </header>

  {#each budget.categories[type] as category (category)}
    {@const items = budget.itemsIn(type, category)}
    <div class="border-b border-line py-4 last:border-0">
      <div class="mb-2 flex min-h-8 items-center justify-between gap-3">
        {#if renaming === category}
          <input
            id="{uid}-rename"
            class="field h-8 max-w-64"
            aria-label="Rename {category}"
            bind:value={renameDraft}
            onblur={finishRename}
            onkeydown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") renaming = null;
            }} />
        {:else}
          <button
            type="button"
            class="group flex items-center gap-2 text-left text-sm font-medium text-fg"
            onclick={() => startRename(category)}
            title="Rename category">
            {category}
            <svg class="size-3 text-faint opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M11 2.5l2.5 2.5L6 12.5H3.5V10z" /></svg>
          </button>
        {/if}

        <div class="flex items-center gap-3 text-xs">
          {#if confirmDelete === category}
            <span class="text-muted">Delete {items.length ? `with ${items.length} item${items.length === 1 ? "" : "s"}` : "category"}?</span>
            <button type="button" class="font-medium text-fg hover:text-accent" onclick={() => { budget.deleteCategory(type, category); confirmDelete = null; }}>Delete</button>
            <button type="button" class="link" onclick={() => (confirmDelete = null)}>Cancel</button>
          {:else}
            <span class="font-mono tabular-nums text-muted">{money(totalOf(items, budget.frequency))}</span>
            <button type="button" class="text-faint transition-colors hover:text-fg" aria-label="Delete category {category}" onclick={() => (confirmDelete = category)}>
              <svg class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
            </button>
          {/if}
        </div>
      </div>

      {#if items.length}
        <ul class="space-y-1.5">
          {#each items as item (item.id)}
            <li class="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1.5 sm:grid-cols-[minmax(0,1fr)_7.5rem_8.5rem_6rem_1.5rem]">
              <input
                id={rowId(item.id)}
                class="field col-span-2 h-9 border-transparent bg-transparent px-2 hover:border-line-strong focus:bg-raised sm:col-span-1"
                placeholder="Item name"
                aria-label="Item name"
                value={item.name}
                onchange={(e) => budget.updateItem(item.id, { name: e.currentTarget.value.trim() })}
                onkeydown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
              <div class="grid grid-cols-2 gap-2 sm:contents">
                <MoneyInput class="h-9" aria-label="Amount for {item.name || 'item'}" value={item.amount} onchange={(amount) => budget.updateItem(item.id, { amount })} />
                <FrequencySelect class="h-9" aria-label="Frequency for {item.name || 'item'}" value={item.frequency} onchange={(frequency) => budget.updateItem(item.id, { frequency })} />
              </div>
              <span class="hidden text-right font-mono text-sm tabular-nums text-fg sm:block">
                {money(convertToFrequency(item.amount, item.frequency, budget.frequency))}
              </span>
              <button
                type="button"
                class="row-start-2 flex size-6 items-center justify-center self-center text-faint transition-colors hover:text-fg sm:row-start-auto"
                aria-label="Remove {item.name || 'item'}"
                onclick={() => budget.removeItem(item.id)}>
                <svg class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
              </button>
            </li>
          {/each}
        </ul>
      {/if}

      <button type="button" class="link mt-2 px-2 text-xs" onclick={() => addItem(category)}>+ Add item</button>
    </div>
  {/each}

  <form class="mt-4 flex gap-2 border-t border-line pt-4" onsubmit={addCategory}>
    <input class="field h-9" placeholder="New {type} category" aria-label="New {type} category" bind:value={newCategory} oninput={() => (newCategoryError = "")} />
    <button type="submit" class="button-ghost shrink-0 !py-1.5 text-xs" disabled={!newCategory.trim()}>Add category</button>
  </form>
  {#if newCategoryError}<p class="mt-1.5 text-xs text-muted" role="alert">{newCategoryError}</p>{/if}
</section>
