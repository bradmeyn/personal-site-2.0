<script lang="ts">
  import type { CsvData } from "@/lib/tools/csv";
  let { data, caption }: { data: CsvData; caption: string } = $props();
</script>

<div class="max-h-[26rem] overflow-auto rounded-lg border border-line">
  <table class="w-full text-sm tabular-nums">
    <caption class="sr-only">{caption}</caption>
    <thead class="sticky top-0 bg-raised text-xs text-faint">
      <tr>
        {#each data.columns as col, i (col)}
          <th scope="col" class="px-3 py-2 font-medium {i === 0 ? 'text-left' : 'text-right'}">{col}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each data.rows as row, r (r)}
        <tr class="border-t border-line">
          {#each row as cell, i (i)}
            <td class="px-3 py-1.5 whitespace-nowrap {i === 0 ? 'text-left text-muted' : 'text-right text-fg'}">{cell}</td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
