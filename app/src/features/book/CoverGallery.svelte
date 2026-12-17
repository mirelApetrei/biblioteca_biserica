<!-- Front and back cover, then the inside photos (each only if there is a photo). -->
<script lang="ts">
  import type { Book } from '@librarie/shared';
  import { ro } from '../../i18n/ro';
  import BookCover from '../../ui/BookCover.svelte';

  let { book }: { book: Book } = $props();
</script>

<div class="gallery">
  <figure class="front">
    <BookCover url={book.coverFrontUrl} title={book.title} book />
    <figcaption>{ro.book.front}</figcaption>
  </figure>
  {#if book.coverBackUrl}
    <figure>
      <BookCover url={book.coverBackUrl} title={book.title} />
      <figcaption>{ro.book.back}</figcaption>
    </figure>
  {/if}
  {#each [book.inside1Url, book.inside2Url].filter(Boolean) as url (url)}
    <figure>
      <BookCover {url} title={book.title} />
      <figcaption>{ro.book.inside}</figcaption>
    </figure>
  {/each}
</div>

<style>
  .gallery {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }
  figure {
    margin: 0;
    max-width: 220px;
  }
  .front {
    padding: 0 var(--space-4) 0 var(--space-1);
  }
  .front figcaption {
    margin-top: var(--space-3);
  }
  figcaption {
    text-align: center;
    color: var(--color-muted);
    font-size: var(--text-sm);
  }
</style>
