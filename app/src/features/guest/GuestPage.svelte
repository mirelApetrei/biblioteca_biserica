<!-- What church members see after scanning the QR code: the books, read only, without login. -->
<script lang="ts">
  import type { Book, Category } from '@librarie/shared';
  import { tick, untrack } from 'svelte';
  import { fetchPublicCatalog } from '../../api/public.api';
  import { navigate, route } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import { filterBooks } from '../../services/search';
  import Button from '../../ui/Button.svelte';
  import EmptyState from '../../ui/EmptyState.svelte';
  import SearchField from '../../ui/SearchField.svelte';
  import Spinner from '../../ui/Spinner.svelte';
  import ThemeToggle from '../../ui/ThemeToggle.svelte';
  import BookGrid from '../catalog/BookGrid.svelte';
  import { fromPublic } from './guest-book';
  import GuestBook from './GuestBook.svelte';

  let books = $state.raw<Book[] | null>(null);
  let categories = $state.raw<Category[]>([]);
  let failed = $state(false);
  let query = $state('');
  let categoryId = $state<string | null>(null);
  let onlyInStock = $state(false);
  /** Where the list was scrolled to before a book was opened. */
  let listTop = 0;

  const openId = $derived(route.name === 'guestBook' ? route.params.id : undefined);
  const visible = $derived(
    filterBooks(books ?? [], { query, categoryId, status: onlyInStock ? 'ok' : 'all', sort: 'title' }),
  );

  async function load() {
    failed = false;
    try {
      const data = await fetchPublicCatalog();
      books = data.books.map(fromPublic);
      categories = data.categories;
    } catch {
      failed = true; // the books already on screen stay there
    }
  }

  $effect(() => {
    untrack(load);
    const again = () => document.visibilityState === 'visible' && void load();
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  });

  $effect(() => {
    const top = openId ? 0 : listTop;
    void tick().then(() => window.scrollTo(0, top));
  });

  function open(id: string) {
    listTop = window.scrollY;
    navigate(`/carti/${id}`);
  }
</script>

<header>
  <strong>{ro.appName}</strong>
  <ThemeToggle />
</header>
<main>
  {#if books === null}
    {#if failed}
      <EmptyState title={ro.guest.failed} hint={ro.guest.failedHint}>
        <Button onclick={load}>{ro.common.retry}</Button>
      </EmptyState>
    {:else}<Spinner />{/if}
  {:else if openId}
    <GuestBook book={books.find((b) => b.id === openId)} />
  {:else}
    <div>
      <h1>{ro.guest.title}</h1>
      <p class="muted">{ro.guest.hint}</p>
    </div>
    <SearchField bind:value={query} placeholder={ro.catalog.searchPlaceholder} />
    <div class="chips">
      <button type="button" aria-pressed={onlyInStock} onclick={() => (onlyInStock = !onlyInStock)}>
        {ro.guest.onlyInStock}
      </button>
      {#each categories as category (category.id)}
        <button
          type="button"
          aria-pressed={categoryId === category.id}
          onclick={() => (categoryId = categoryId === category.id ? null : category.id)}
        >
          {category.name}
        </button>
      {/each}
    </div>
    <p class="muted">{ro.catalog.count(visible.length)}</p>
    {#if visible.length > 0}
      <BookGrid books={visible} onopen={open} />
    {:else}
      <EmptyState title={ro.catalog.emptyTitle} hint={ro.guest.noMatch} />
    {/if}
  {/if}
</main>

<style>
  header {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: calc(var(--safe-top) + var(--space-2)) var(--space-4) var(--space-2);
    background: var(--color-bg);
    border-bottom: 1px solid var(--color-border);
  }
  main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-3);
    max-width: 900px;
    margin: 0 auto;
    padding: var(--space-4) var(--space-4) calc(var(--safe-bottom) + var(--space-6));
  }
  .muted {
    margin: 0;
    color: var(--color-muted);
    font-size: var(--text-sm);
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
  .chips [aria-pressed="true"] {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: var(--color-primary-contrast);
  }
</style>
