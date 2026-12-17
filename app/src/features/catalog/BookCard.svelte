<!-- One catalog tile: cover, title, author, price, stock badge. Tap to open the book. -->
<script lang="ts">
  import { currencyOf, formatMoney, type Book } from '@librarie/shared';
  import BookCover from '../../ui/BookCover.svelte';
  import StockBadge from '../../ui/StockBadge.svelte';

  let { book, onopen }: { book: Book; onopen: (id: string) => void } = $props();
</script>

<button class="card" type="button" onclick={() => onopen(book.id)}>
  <span class="stage"><BookCover url={book.coverFrontUrl} title={book.title} thumb book /></span>
  <strong class="title">{book.title}</strong>
  <span class="author">{book.authors.join(', ')}</span>
  <span class="facts">
    <span class="price">{formatMoney(book.price, currencyOf(book))}</span>
    <span><StockBadge stock={book.stock} lowStockAt={book.lowStockAt} /></span>
  </span>
</button>

<style>
  .card {
    --press: 0.97;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto 1fr auto;
    gap: var(--space-1);
    text-align: left;
    padding: var(--space-2) var(--space-2) var(--space-3);
    border: 1px solid var(--color-border);
    border-radius: 18px;
    background: var(--color-surface);
    box-shadow: var(--shadow-card);
  }
  /* The book stands on a wooden shelf, lit from the upper left. */
  .stage {
    display: block;
    margin-bottom: var(--space-2);
    padding: var(--space-4) 20% 15px 17%;
    border-radius: 12px;
    overflow: hidden;
    background:
      linear-gradient(var(--shade-book), transparent) 0 100% / 100% 5px no-repeat,
      var(--shelf) 0 100% / 100% 13px no-repeat,
      radial-gradient(circle at 30% 10%, var(--color-surface), var(--color-surface-2) 75%);
  }
  /* The book turns towards you when the card is touched. */
  .card:active,
  .card:focus-visible {
    --turn: -4deg;
  }
  @media (hover: hover) {
    .card:hover {
      --turn: -4deg;
    }
  }
  .title {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    padding: 0 var(--space-1);
    font-family: var(--font-title);
    line-height: 1.25;
  }
  .author {
    padding: 0 var(--space-1);
    color: var(--color-muted);
    font-size: var(--text-sm);
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-1) var(--space-1) 0;
  }
  .price {
    font-weight: 700;
    color: var(--color-primary-text);
  }
</style>
