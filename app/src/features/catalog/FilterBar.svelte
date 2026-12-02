<!-- Category chips, stock-status select and sort select. -->
<script lang="ts">
  import { ro } from '../../i18n/ro';
  import { catalog } from './catalog.store.svelte';
</script>

<div class="bar">
  <div class="chips" role="group" aria-label={ro.form.category}>
    <button type="button" class:on={catalog.categoryId === null} onclick={() => (catalog.categoryId = null)}>
      {ro.catalog.allCategories}
    </button>
    {#each catalog.categories as category (category.id)}
      <button type="button" class:on={catalog.categoryId === category.id} onclick={() => (catalog.categoryId = category.id)}>
        {category.name}
      </button>
    {/each}
  </div>
  <div class="selects">
    <select bind:value={catalog.status} aria-label={ro.book.stock}>
      {#each ['all', 'ok', 'low', 'out'] as key (key)}
        <option value={key}>{ro.catalog.status[key as 'all']}</option>
      {/each}
    </select>
    <select bind:value={catalog.sort} aria-label={ro.catalog.sortLabel}>
      <option value="title">{ro.catalog.sort.title}</option>
      <option value="recent">{ro.catalog.sort.recent}</option>
    </select>
  </div>
</div>

<style>
  .bar {
    display: grid;
    gap: var(--space-2);
  }
  .chips {
    display: flex;
    gap: var(--space-2);
    overflow-x: auto;
    padding-bottom: var(--space-1);
  }
  .chips button {
    flex: none;
    min-height: 40px;
    padding: 0 var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: 999px;
    background: var(--color-surface);
  }
  .chips .on {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: var(--color-primary-contrast);
  }
  .selects {
    display: flex;
    gap: var(--space-2);
  }
  select {
    flex: 1;
    min-height: 40px;
    padding: 0 var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
  }
</style>
