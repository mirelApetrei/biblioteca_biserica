<!-- Cover image with lazy loading. Without a photo: a cloth-bound cover with the first letter. -->
<script lang="ts">
  import { coverThumbUrl } from '@librarie/shared';

  interface Props {
    url: string;
    title: string;
    /** Use the small 320 px version (for grids). */
    thumb?: boolean;
    /** Show it as a standing book, slightly turned, with a spine and page edges. */
    book?: boolean;
  }
  let { url, title, thumb = false, book = false }: Props = $props();
  let failed = $state(false);
  /** The same title always gets the same cloth. */
  const cloth = $derived([...title].reduce((sum, c) => sum + (c.codePointAt(0) ?? 0), 0) % 5);
  const src = $derived(thumb ? coverThumbUrl(url) : url);
</script>

<div class="stand" class:book>
<div class="cover" class:bound={!url || failed} data-cloth={cloth}>
  {#if url && !failed}
    <img {src} alt={title} loading="lazy" onerror={() => (failed = true)} />
  {:else}
    <span class="letter" aria-hidden="true">{title.charAt(0).toUpperCase()}</span>
  {/if}
</div>
</div>

<style>
  .stand {
    position: relative;
  }
  .cover {
    aspect-ratio: 2 / 3;
    border-radius: var(--radius-sm);
    overflow: hidden;
    background: var(--color-surface-2);
    display: grid;
    place-items: center;
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  /* Cloth bindings with paper-coloured lettering: the same in both themes, like real books. */
  .bound {
    background: #6f2434;
    outline: 1px solid rgb(245 228 205 / 50%);
    outline-offset: -8px;
  }
  .bound[data-cloth="1"] {
    background: #a04a38;
  }
  .bound[data-cloth="2"] {
    background: #4f5a2c;
  }
  .bound[data-cloth="3"] {
    background: #5a3a2a;
  }
  .bound[data-cloth="4"] {
    background: #37505c;
  }
  .letter {
    font-family: var(--font-title);
    font-size: 2.5rem;
    font-weight: 700;
    color: #f6e7d0;
  }

  .book {
    perspective: 700px;
  }
  .book .cover {
    position: relative;
    border-radius: 2px 5px 5px 2px;
    transform: rotateY(var(--turn, -16deg));
    transform-origin: 40% 50%;
    transition: transform 0.35s ease-out;
    box-shadow:
      1px 1px 0 var(--color-page),
      2px 1px 0 var(--color-page-line),
      3px 2px 0 var(--color-page),
      4px 2px 0 var(--color-page-line),
      5px 3px 0 var(--color-page),
      12px 14px 20px -6px var(--shade-book);
  }
  /* The fold next to the spine, and light falling from the left. */
  .book .cover::after {
    content: "";
    position: absolute;
    inset: 0;
    background:
      linear-gradient(
        90deg,
        rgb(0 0 0 / 28%) 0,
        rgb(255 255 255 / 28%) 3%,
        rgb(0 0 0 / 20%) 6.5%,
        transparent 11%
      ),
      linear-gradient(115deg, rgb(255 255 255 / 18%) 0, transparent 42%, rgb(0 0 0 / 14%) 100%);
  }
</style>
