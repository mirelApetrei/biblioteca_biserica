<!-- Responsive grid of book cards (2 columns on phones, more on wider screens). -->
<script lang="ts">
  import type { Book } from '@librarie/shared';
  import BookCard from './BookCard.svelte';

  let { books, onopen }: { books: Book[]; onopen: (id: string) => void } = $props();
</script>

<ul class="grid">
  {#each books as book (book.id)}
    <li><BookCard {book} {onopen} /></li>
  {/each}
</ul>

<style>
  .grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: var(--space-3);
  }
  li {
    display: grid;
  }
</style>
