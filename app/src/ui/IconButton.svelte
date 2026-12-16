<!-- Round icon-only button; `label` is read by screen readers. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label: string;
    onclick?: (event: MouseEvent) => void;
    children: Snippet;
  }
  let { label, onclick, children }: Props = $props();
</script>

<button class="icon" type="button" aria-label={label} title={label} {onclick}>
  {@render children()}
</button>

<style>
  .icon {
    --press: 0.88;
    width: var(--tap);
    height: var(--tap);
    display: grid;
    place-items: center;
    border: none;
    border-radius: 50%;
    background: transparent;
    font-size: 1.4rem;
  }
  .icon:active {
    background: var(--color-surface-2);
  }
</style>
