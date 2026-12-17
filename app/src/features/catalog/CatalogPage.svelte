<!-- Main screen: search, filters and the cover grid. -->
<script lang="ts">
  import { navigate } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import Button from '../../ui/Button.svelte';
  import EmptyState from '../../ui/EmptyState.svelte';
  import SearchField from '../../ui/SearchField.svelte';
  import { formatUntil, isUnlimited } from '../adders/periods';
  import { auth } from '../auth/auth.store.svelte';
  import { scanner } from '../scan/scanner.svelte';
  import BookGrid from './BookGrid.svelte';
  import FilterBar from './FilterBar.svelte';
  import { catalog } from './catalog.store.svelte';

  /** Set for librarians only. */
  const until = $derived(auth.user?.addUntil);
</script>

<div class="page">
  {#if auth.canAdd}
    <div class="add">
      <Button variant="secondary" onclick={() => (scanner.open = true)}>＋ {ro.catalog.scanNew}</Button>
      <Button variant="ghost" onclick={() => navigate('/add')}>{ro.form.noBarcode}</Button>
    </div>
    {#if until && !isUnlimited(until)}<p class="count">{ro.adders.youMay(formatUntil(until))}</p>{/if}
  {/if}
  <SearchField bind:value={catalog.query} placeholder={ro.catalog.searchPlaceholder} />
  <FilterBar />
  <p class="count">{ro.catalog.count(catalog.visible.length)}</p>
  {#if catalog.visible.length > 0}
    <BookGrid books={catalog.visible} onopen={(id) => navigate(`/book/${id}`)} />
  {:else if catalog.loaded}
    <EmptyState
      title={ro.catalog.emptyTitle}
      hint={catalog.books.length === 0 ? ro.catalog.emptyCatalog : ro.catalog.emptyHint}
    />
  {/if}
</div>

<style>
  .page {
    display: grid;
    gap: var(--space-3);
  }
  .add {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .count {
    margin: 0;
    color: var(--color-muted);
    font-size: var(--text-sm);
  }
</style>
