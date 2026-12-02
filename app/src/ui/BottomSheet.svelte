<!-- Slide-up panel for quick actions (selling, restocking). Closes with Escape or a tap outside. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ro } from '../i18n/ro';

  interface Props {
    open: boolean;
    title: string;
    onclose: () => void;
    children: Snippet;
  }
  let { open, title, onclose, children }: Props = $props();
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && onclose()} />

{#if open}
  <div class="backdrop" role="presentation" onclick={onclose}></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
    <header>
      <h2>{title}</h2>
      <button type="button" class="close" onclick={onclose} aria-label={ro.common.close}>✕</button>
    </header>
    {@render children()}
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgb(0 0 0 / 45%);
    z-index: 40;
  }
  .sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 41;
    background: var(--color-surface);
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    padding: var(--space-4) var(--space-4) calc(var(--space-4) + var(--safe-bottom));
    display: grid;
    gap: var(--space-4);
    box-shadow: var(--shadow);
    animation: rise 0.2s ease-out;
    max-width: 640px;
    margin: 0 auto;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .close {
    width: var(--tap);
    height: var(--tap);
    border: none;
    background: transparent;
    font-size: 1.2rem;
  }
  @keyframes rise {
    from {
      transform: translateY(40px);
      opacity: 0;
    }
  }
</style>
