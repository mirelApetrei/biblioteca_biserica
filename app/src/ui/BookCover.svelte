<!-- Cover image with lazy loading and a lettered placeholder when there is no photo. -->
<script lang="ts">
  import { coverThumbUrl } from '@librarie/shared';

  interface Props {
    url: string;
    title: string;
    /** Use the small 320 px version (for grids). */
    thumb?: boolean;
  }
  let { url, title, thumb = false }: Props = $props();
  let failed = $state(false);
  const src = $derived(thumb ? coverThumbUrl(url) : url);
</script>

<div class="cover">
  {#if url && !failed}
    <img {src} alt={title} loading="lazy" onerror={() => (failed = true)} />
  {:else}
    <span class="letter" aria-hidden="true">{title.charAt(0).toUpperCase()}</span>
  {/if}
</div>

<style>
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
  .letter {
    font-size: 2.5rem;
    font-weight: 700;
    color: var(--color-muted);
  }
</style>
