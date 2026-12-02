<!-- Large, friendly button. Variants: primary, secondary, ghost, danger. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    full?: boolean;
    type?: 'button' | 'submit';
    disabled?: boolean;
    onclick?: (event: MouseEvent) => void;
    children: Snippet;
  }
  let { variant = 'primary', full = false, type = 'button', disabled = false, onclick, children }: Props = $props();
</script>

<button class="btn {variant}" class:full {type} {disabled} {onclick}>
  {@render children()}
</button>

<style>
  .btn {
    min-height: var(--tap);
    padding: 0 var(--space-5);
    border: 2px solid transparent;
    border-radius: var(--radius-md);
    font-weight: 600;
    transition: transform 0.08s;
  }
  .btn:active:not(:disabled) {
    transform: scale(0.97);
  }
  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .full {
    width: 100%;
  }
  .primary {
    background: var(--color-primary);
    color: var(--color-primary-contrast);
  }
  .secondary {
    background: var(--color-surface-2);
    border-color: var(--color-border);
  }
  .ghost {
    background: transparent;
    color: var(--color-primary);
  }
  .danger {
    background: var(--color-danger-bg);
    color: var(--color-danger);
  }
</style>
