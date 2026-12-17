<!-- One book: covers, details, the big "Vândut" button and its movement history. -->
<script lang="ts">
  import { currencyOf, formatMoney, type Movement, type MovementType } from '@librarie/shared';
  import { fetchMovements } from '../../api/movements.api';
  import { navigate, route } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import { editBook } from '../../services/book.service';
  import Button from '../../ui/Button.svelte';
  import Card from '../../ui/Card.svelte';
  import EmptyState from '../../ui/EmptyState.svelte';
  import StockBadge from '../../ui/StockBadge.svelte';
  import { showToast } from '../../ui/toast.store.svelte';
  import { auth } from '../auth/auth.store.svelte';
  import { catalog } from '../catalog/catalog.store.svelte';
  import SellSheet from '../sell/SellSheet.svelte';
  import CoverGallery from './CoverGallery.svelte';
  import DeleteBook from './DeleteBook.svelte';
  import MovementList from './MovementList.svelte';

  const id = $derived(route.params.id ?? '');
  const book = $derived(catalog.byId(id));
  let mode = $state<MovementType | null>(null);
  let movements = $state<Movement[]>([]);

  $effect(() => {
    const bookId = id;
    fetchMovements(bookId).then((list) => (movements = list)).catch(() => (movements = []));
  });

  async function toggleHidden() {
    if (!book) return;
    try {
      await editBook(book.id, { active: !book.active, baseModifiedAt: book.modifiedAt });
    } catch {
      showToast(ro.common.offlineAction);
    }
  }
</script>

{#if !book}
  <EmptyState title={ro.book.notFound}>
    <Button onclick={() => navigate('/catalog')}>{ro.common.back}</Button>
  </EmptyState>
{:else}
  <div class="page">
    <button class="back" type="button" onclick={() => navigate('/catalog')}>← {ro.nav.catalog}</button>
    <CoverGallery {book} />
    <div>
      <h1>{book.title}</h1>
      {#if book.subtitle}<p class="muted">{book.subtitle}</p>{/if}
      <p class="muted">{book.authors.join(', ')}</p>
    </div>
    <Card>
      <dl>
        <dt>{ro.book.price}</dt><dd>{formatMoney(book.price, currencyOf(book))}</dd>
        <dt>{ro.book.stock}</dt><dd><StockBadge stock={book.stock} lowStockAt={book.lowStockAt} /></dd>
        <dt>{ro.book.code}</dt><dd>{book.code}</dd>
        {#if book.location}<dt>{ro.book.location}</dt><dd>{book.location}</dd>{/if}
      </dl>
    </Card>
    {#if auth.canSell}
      <Button full disabled={!book.active} onclick={() => (mode = 'Sale')}>{ro.book.sell}</Button>
    {/if}
    {#if auth.isAdmin}
      <div class="actions">
        <Button variant="secondary" onclick={() => (mode = 'Restock')}>{ro.book.restock}</Button>
        <Button variant="secondary" onclick={() => navigate(`/book/${book.id}/edit`)}>{ro.book.edit}</Button>
        <Button variant="secondary" onclick={() => (mode = 'Adjustment')}>{ro.book.adjust}</Button>
        <Button variant="ghost" onclick={toggleHidden}>{book.active ? ro.book.hide : ro.book.unhide}</Button>
      </div>
    {/if}
    <h2>{ro.book.history}</h2>
    <MovementList {movements} />
    {#if auth.isAdmin}<DeleteBook {book} />{/if}
    <SellSheet {book} {mode} onclose={() => (mode = null)} />
  </div>
{/if}

<style>
  .page {
    display: grid;
    gap: var(--space-4);
  }
  .back {
    justify-self: start;
    min-height: var(--tap);
    border: none;
    background: transparent;
    color: var(--color-primary-text);
    font-weight: 600;
  }
  .muted {
    margin: var(--space-1) 0 0;
    color: var(--color-muted);
  }
  dl {
    margin: 0;
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--space-2) var(--space-4);
  }
  dt {
    color: var(--color-muted);
  }
  dd {
    margin: 0;
    font-weight: 600;
  }
  .actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
</style>
