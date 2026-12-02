<!-- Front and back cover side by side (back only if there is a photo). -->
<script lang="ts">
  import type { Book } from '@librarie/shared';
  import { ro } from '../../i18n/ro';
  import BookCover from '../../ui/BookCover.svelte';

  let { book }: { book: Book } = $props();
</script>

<div class="gallery">
  <figure>
    <BookCover url={book.coverFrontUrl} title={book.title} />
    <figcaption>{ro.book.front}</figcaption>
  </figure>
  {#if book.coverBackUrl}
    <figure>
      <BookCover url={book.coverBackUrl} title={book.title} />
      <figcaption>{ro.book.back}</figcaption>
    </figure>
  {/if}
</div>

<style>
  .gallery {
    display: flex;
    gap: var(--space-3);
  }
  figure {
    margin: 0;
    flex: 1;
    max-width: 220px;
  }
  figcaption {
    text-align: center;
    color: var(--color-muted);
    font-size: var(--text-sm);
  }
</style>
