<!-- Renders the toast queue above the bottom navigation. -->
<script lang="ts">
  import { dismissToast, toasts } from './toast.store.svelte';
</script>

<div class="stack" aria-live="polite">
  {#each toasts.items as toast (toast.id)}
    <div class="toast">
      <span>{toast.text}</span>
      {#if toast.actionLabel}
        <button
          type="button"
          onclick={() => {
            toast.onAction?.();
            dismissToast(toast.id);
          }}>{toast.actionLabel}</button
        >
      {/if}
    </div>
  {/each}
</div>

<style>
  .stack {
    position: fixed;
    left: var(--space-3);
    right: var(--space-3);
    bottom: calc(var(--nav-height) + var(--safe-bottom) + var(--space-3));
    z-index: 60;
    display: grid;
    gap: var(--space-2);
    pointer-events: none;
  }
  .toast {
    pointer-events: auto;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    background: var(--color-text);
    color: var(--color-bg);
    box-shadow: var(--shadow);
  }
  button {
    min-height: 40px;
    padding: 0 var(--space-3);
    border: none;
    border-radius: var(--radius-sm);
    background: transparent;
    color: inherit;
    font-weight: 700;
    text-decoration: underline;
  }
</style>
