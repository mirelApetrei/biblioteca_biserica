<!-- One catalog tile: cover, title, author, price, stock badge. Tap to open the book. -->
<script lang="ts">
  import { currencyOf, formatMoney, type Book } from '@librarie/shared';
  import BookCover from '../../ui/BookCover.svelte';
  import StockBadge from '../../ui/StockBadge.svelte';

  let { book, onopen }: { book: Book; onopen: (id: string) => void } = $props();
</script>

<button class="card" type="button" onclick={() => onopen(book.id)}>
  <BookCover url={book.coverFrontUrl} title={book.title} thumb />
  <strong class="title">{book.title}</strong>
  <span class="author">{book.authors.join(', ')}</span>
  <span class="price">{formatMoney(book.price, currencyOf(book))}</span>
  <span><StockBadge stock={book.stock} lowStockAt={book.lowStockAt} /></span>
</button>

<style>
  .card {
    --press: 0.97;
    display: grid;
    gap: var(--space-1);
    align-content: start;
    text-align: left;
    padding: var(--space-2);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
  }
  .title {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .author {
    color: var(--color-muted);
    font-size: var(--text-sm);
  }
  .price {
    font-weight: 700;
  }
</style>
