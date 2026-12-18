<!-- One book as a visitor sees it: photos, price, copies left and the description. -->
<script lang="ts">
  import { type Book, currencyOf, formatMoney } from '@librarie/shared';
  import { navigate } from '../../app/router.svelte';
  import { ro } from '../../i18n/ro';
  import Card from '../../ui/Card.svelte';
  import EmptyState from '../../ui/EmptyState.svelte';
  import StockBadge from '../../ui/StockBadge.svelte';
  import CoverGallery from '../book/CoverGallery.svelte';

  let { book }: { book: Book | undefined } = $props();
</script>

<button class="back" type="button" onclick={() => navigate('/carti')}>← {ro.guest.allBooks}</button>
{#if !book}
  <EmptyState title={ro.guest.gone} />
{:else}
  <CoverGallery {book} />
  <div>
    <h1>{book.title}</h1>
    {#if book.subtitle}<p class="muted">{book.subtitle}</p>{/if}
    <p class="muted">{book.authors.join(', ')}</p>
  </div>
  <Card>
    <dl>
      <dt>{ro.book.price}</dt><dd>{formatMoney(book.price, currencyOf(book))}</dd>
      <dt>{ro.book.stock}</dt><dd><StockBadge stock={book.stock} lowStockAt={0} /></dd>
      {#if book.publisher}<dt>{ro.guest.publisher}</dt><dd>{book.publisher}</dd>{/if}
      {#if book.year}<dt>{ro.guest.year}</dt><dd>{book.year}</dd>{/if}
      {#if book.pages}<dt>{ro.guest.pages}</dt><dd>{book.pages}</dd>{/if}
    </dl>
  </Card>
  {#if book.description}<p class="description">{book.description}</p>{/if}
{/if}

<style>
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
  .description {
    margin: 0;
    white-space: pre-line;
  }
</style>
