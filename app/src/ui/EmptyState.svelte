<!-- Friendly message shown when a list is empty. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    hint?: string;
    children?: Snippet;
  }
  let { title, hint, children }: Props = $props();
</script>

<div class="empty">
  <p class="icon" aria-hidden="true">📚</p>
  <h2>{title}</h2>
  {#if hint}<p class="hint">{hint}</p>{/if}
  {@render children?.()}
</div>

<style>
  .empty {
    display: grid;
    gap: var(--space-2);
    justify-items: center;
    text-align: center;
    padding: var(--space-6) var(--space-4);
  }
  .icon {
    font-size: 3rem;
    margin: 0;
  }
  .hint {
    color: var(--color-muted);
    margin: 0;
  }
</style>
