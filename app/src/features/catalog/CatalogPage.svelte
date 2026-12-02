<!-- Main screen: search, filters and the cover grid. -->
<script lang="ts">
  import { navigate } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import Button from '../../ui/Button.svelte';
  import EmptyState from '../../ui/EmptyState.svelte';
  import SearchField from '../../ui/SearchField.svelte';
  import BookGrid from './BookGrid.svelte';
  import FilterBar from './FilterBar.svelte';
  import { catalog } from './catalog.store.svelte';
</script>

<div class="page">
  <SearchField bind:value={catalog.query} placeholder={ro.catalog.searchPlaceholder} />
  <FilterBar />
  <p class="count">{ro.catalog.count(catalog.visible.length)}</p>
  {#if catalog.visible.length > 0}
    <BookGrid books={catalog.visible} onopen={(id) => navigate(`/book/${id}`)} />
  {:else if catalog.loaded}
    <EmptyState
      title={ro.catalog.emptyTitle}
      hint={catalog.books.length === 0 ? ro.catalog.emptyCatalog : ro.catalog.emptyHint}
    >
      <Button onclick={() => navigate('/add')}>{ro.form.noBarcode}</Button>
    </EmptyState>
  {/if}
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-3);
  }
  .count {
    margin: 0;
    color: var(--color-muted);
    font-size: var(--text-sm);
  }
</style>
